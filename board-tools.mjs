import encodeBaselineJpeg from 'jpeg-js/lib/encoder.js';
import {draftFileAccept,cleanDraftDescriptor,saveDraftFile,getDraftFile} from './draft-media.mjs';
import {parseBoardMedia, cleanBoardMedia, boardPlayer, boardMediaLink} from './media-links.mjs';
import {prepareAvatar as prepareAvatarImage,validateAvatar,serializePostingProfile,parsePostingProfile} from './profile-portable.mjs';
const prepareAvatar=file=>prepareAvatarImage(file,encodeBaselineJpeg);
window.ThreadloomBoardTools=Object.freeze({draftFileAccept,cleanDraftDescriptor,saveDraftFile,getDraftFile,parseBoardMedia,cleanBoardMedia,boardPlayer,boardMediaLink,prepareAvatar,validateAvatar,serializePostingProfile,parsePostingProfile});

