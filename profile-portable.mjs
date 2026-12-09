const PREFIX = 'data:image/jpeg;base64,';
export const MAX_AVATAR_BYTES = 12000;
export const AVATAR_EDGE = 128;
export const MAX_PROFILE_LENGTH = 20000;
const INVALID = 'Choose a valid JPEG profile picture.';
const word = (s, i) => (s.charCodeAt(i) << 8) | s.charCodeAt(i + 1);

// Accept only one bounded, baseline JPEG scan. Extensions, embedded
// thumbnails, comments, and trailing data aren't allowed.
function inspectJpeg(s, stripMetadata = false) {
  const byte = i => s.charCodeAt(i);
  const fail = () => { throw new Error(INVALID); };
  if (word(s, 0) !== 0xffd8) fail();
  let pos = 2, frame = false, tables = 0, huffman = 0, jfif = false;
  const components = new Map();
  let output = s.slice(0, 2);
  while (pos + 4 <= s.length) {
    const mark = word(s, pos);
    const len = word(s, pos + 2);
    const start = pos + 4, end = pos + 2 + len;
    if (len < 2 || end > s.length) fail();
    if (mark === 0xffe0 && !jfif && len === 16 && s.slice(start,start+5) === 'JFIF\0' &&
        byte(start+5) === 1 && byte(start+6) <= 2 && byte(start+7) <= 2 &&
        byte(end-2) === 0 && byte(end-1) === 0) {
      jfif = true;
    } else if (stripMetadata && ((mark >= 0xffe0 && mark <= 0xffef) || mark === 0xfffe)) {
      pos = end;
      continue;
    } else if (mark === 0xffdb) {
      if (len <= 2 || (len - 2) % 65) fail();
      for (let t = start; t < end; t += 65) {
        const id = byte(t);
        if (id > 3 || tables & (1 << id)) fail();
        for (let j = t + 1; j < t + 65; j++) if (!byte(j)) fail();
        tables |= 1 << id;
      }
    } else if (mark === 0xffc4) {
      let t = start;
      while (t < end) {
        if (t + 17 > end) fail();
        const id = byte(t++), klass = id >> 4, index = id & 15;
        if (klass > 1 || index > 3 || huffman & (1 << (klass * 4 + index))) fail();
        let n = 0, capacity = 1;
        for (let u = 0; u < 16; u++) {
          const count = byte(t++);
          capacity = capacity * 2 - count;
          n += count;
          if (capacity <= 0) fail();
        }
        if (!n || n > 256 || t + n > end) fail();
        t += n;
        huffman |= 1 << (klass * 4 + index);
      }
      if (start === end) fail();
    } else if (mark === 0xffc0) {
      if (frame || len < 11 || byte(start) !== 8) fail();
      const h = word(s,start+1), w = word(s,start+3), count = byte(start+5);
      if (!h || w !== h || h > AVATAR_EDGE || ![1,3].includes(count) || len !== 8 + count * 3) fail();
      for (let t = start + 6; t < end; t += 3) {
        const id = byte(t), sampling = byte(t+1), table = byte(t+2);
        if (components.has(id) || ![0x11,0x12,0x21,0x22].includes(sampling) || table > 3) fail();
        components.set(id,table);
      }
      frame = true;
    } else if (mark === 0xffda) {
      const count = byte(start);
      if (!frame || !tables || !huffman || count !== components.size ||
          len !== 6 + count * 2 || word(s,end-3) !== 63 || byte(end-1) !== 0) fail();
      const seen = new Set();
      for (let t = start+1; t < end-3; t += 2) {
        const component = byte(t), sel = byte(t+1);
        const dc = sel >> 4, ac = sel & 15;
        if (!components.has(component) || seen.has(component) || dc > 3 || ac > 3 ||
            !(huffman & (1 << dc)) || !(huffman & (1 << (4 + ac))) ||
            !(tables & (1 << components.get(component)))) fail();
        seen.add(component);
      }
      if (end + 2 >= s.length) fail();
      for (let i = end; i < s.length - 2; i++) {
        if (byte(i) === 0xff && (++i >= s.length - 2 || byte(i) !== 0)) fail();
      }
      if (word(s,s.length-2) !== 0xffd9) fail();
      return output + s.slice(pos);
    } else {
      fail();
    }
    output += s.slice(pos,end);
    pos = end;
  }
  fail();
}

export function validateAvatar(dataUrl) {
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith(PREFIX) ||
      dataUrl.length > PREFIX.length + Math.ceil(MAX_AVATAR_BYTES / 3) * 4) throw new Error(INVALID);
  const payload = dataUrl.slice(PREFIX.length);
  if (!payload || !/^[A-Za-z0-9+/]+={0,2}$/.test(payload) || payload.length % 4) throw new Error(INVALID);
  const binary = atob(payload);
  if (binary.length > MAX_AVATAR_BYTES || btoa(binary) !== payload) throw new Error(INVALID);
  inspectJpeg(binary);
  return dataUrl;
}

const imageError = 'Choose a JPG, PNG, GIF or WebP image under 10 MB.';
const pictureType = async file => {
  const bytes = new Uint8Array(await file.slice(0,48).arrayBuffer());
  const wordAt = (offset, value) => [...value].every((c,i) => bytes[offset+i]===c.charCodeAt(0));
  if(bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return 'image/jpeg';
  if(bytes[0]===137&&wordAt(1,'PNG\r\n\x1a\n'))return 'image/png';
  if(wordAt(0,'GIF87a')||wordAt(0,'GIF89a'))return 'image/gif';
  if(wordAt(0,'RIFF')&&wordAt(8,'WEBP'))return 'image/webp';
  if(wordAt(4,'ftyp')&&(wordAt(8,'avif')||wordAt(8,'avis')))return 'image/avif';
  throw new Error(imageError);
};
async function readPicture(file){
  if(typeof createImageBitmap==='function'){
    try{const bitmap=await createImageBitmap(file);return {image:bitmap,width:bitmap.width,height:bitmap.height,close:()=>bitmap.close()};}catch{}
  }
  const url=URL.createObjectURL(file);
  try{
    const img=new Image();
    await new Promise((resolve,reject)=>{
      img.onload=resolve;
      img.onerror=()=>reject(new Error('This image could not be opened. Try another copy.'));
      img.src=url;
    });
    return {image:img,width:img.naturalWidth,height:img.naturalHeight,close:()=>URL.revokeObjectURL(url)};
  }catch(e){URL.revokeObjectURL(url);throw e;}
}
export async function prepareAvatar(file, baselineEncode) {
  if (!file?.size || file.size > 10 * 1024 * 1024) throw new Error(imageError);
  const mime=await pictureType(file);
  const picture=await readPicture(file.slice(0,file.size,mime));
  const {image,width,height}=picture;
  try {
    if (!width || !height || width * height > 32000000) throw new Error('This image is too large. Try a smaller copy.');
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', {alpha: false,willReadFrequently:true});
    if (!ctx) throw new Error('This browser could not resize the picture.');
    const crop = Math.min(width,height);
    for (const edge of [AVATAR_EDGE, 96]) {
      canvas.width = canvas.height = edge;
      ctx.fillStyle = '#15121b';
      ctx.fillRect(0,0,edge,edge);
      ctx.drawImage(image,(width-crop)/2,(height-crop)/2,crop,crop,0,0,edge,edge);
      for (const quality of [84,72,55,38]) {
        try{
          const jpeg = canvas.toDataURL('image/jpeg', quality/100);
          if(jpeg.startsWith(PREFIX)){
            const stripped = inspectJpeg(atob(jpeg.slice(PREFIX.length)), true);
            if (stripped.length <= MAX_AVATAR_BYTES) return validateAvatar(PREFIX + btoa(stripped));
          }
        }catch{}
        if(typeof baselineEncode==='function'){
          try{
            const raw = baselineEncode(ctx.getImageData(0,0,edge,edge),quality).data;
            if(raw.length<=MAX_AVATAR_BYTES)
              return validateAvatar(PREFIX+btoa(String.fromCharCode(...raw)));
          }catch{}
        }
      }
    }
    throw new Error('This image opened, but Threadloom could not save it as a profile picture. Try a smaller copy.');
  } finally {
    picture.close();
  }
}

function allowedProfile(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid Threadloom profile file.');
  const result = {};
  for (const [key, max] of [['name',80],['pronouns',40],['bio',600]]) {
    const v = Object.hasOwn(value,key) ? value[key] : '';
    if (typeof v !== 'string' || v.length > max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(v))
      throw new Error('Invalid Threadloom profile field: ' + key);
    result[key] = v.trim();
  }
  const avatar = Object.hasOwn(value,'avatar') ? value.avatar : '';
  result.avatar = avatar === '' ? '' : validateAvatar(avatar);
  return result;
}

export function serializePostingProfile(profile) {
  return JSON.stringify({format: 'threadloom-profile', version: 1, profile: allowedProfile(profile)}, null, 2);
}

export function parsePostingProfile(json) {
  if (typeof json !== 'string' || json.length > MAX_PROFILE_LENGTH) throw new Error('Invalid Threadloom profile file.');
  const doc = JSON.parse(json);
  if (!doc || doc.format !== 'threadloom-profile' || doc.version !== 1) throw new Error('Not a supported Threadloom profile file.');
  return allowedProfile(doc.profile);
}
