import {draftFileAccept,cleanDraftDescriptor,saveDraftFile,getDraftFile} from './draft-media.mjs';
import {parseBoardMedia, cleanBoardMedia, boardPlayer, boardMediaLink} from './media-links.mjs';
import {prepareAvatar,validateAvatar,serializePostingProfile,parsePostingProfile} from './profile-portable.mjs';
window.ThreadloomBoardTools=Object.freeze({draftFileAccept,cleanDraftDescriptor,saveDraftFile,getDraftFile,parseBoardMedia,cleanBoardMedia,boardPlayer,boardMediaLink,prepareAvatar,validateAvatar,serializePostingProfile,parsePostingProfile});

