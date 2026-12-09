import WaveSurfer from 'wavesurfer.js';
const MAX_WAVE_BYTES=8*1024*1024;
export async function mountWaveform(container, audio) {
  const abort=new AbortController();
  const dispose=()=>abort.abort();
  container.addEventListener('threadloom:close-player',dispose,{once:true});
  let wave;
  try{
    const source=audio.src;
    if(!source.startsWith('blob:')){
      const head=await fetch(source,{method:'HEAD',signal:abort.signal,credentials:'omit',referrerPolicy:'no-referrer'});
      const size=Number(head.headers.get('content-length'));
      if(!head.ok||!size||size>MAX_WAVE_BYTES||!container.isConnected)return;
    }
    if(!container.isConnected||abort.signal.aborted)return;
    wave=WaveSurfer.create({container,media:audio,height:38,barWidth:2,barGap:2,barRadius:2,cursorWidth:0,waveColor:'#789784',progressColor:'#a5e7bd',fetchParams:{credentials:'omit',referrerPolicy:'no-referrer',signal:abort.signal}});
    wave.on('ready',()=>{if(container.isConnected)container.removeAttribute('data-pending');});
    wave.on('error',()=>{container.setAttribute('data-pending','');});
    container.addEventListener('threadloom:close-player',()=>wave.destroy(),{once:true});
  }catch{} // Native audio remains available when its host doesn't provide waveform access.
}
