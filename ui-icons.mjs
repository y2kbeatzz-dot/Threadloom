// Hugeicons Core Free Icons (MIT); built locally, no runtime network dependency.
import Home01 from '@hugeicons/core-free-icons/Home01Icon';
import Search01 from '@hugeicons/core-free-icons/Search01Icon';
import Add01 from '@hugeicons/core-free-icons/Add01Icon';
import AddSquare from '@hugeicons/core-free-icons/AddSquareIcon';
import Bookmark01 from '@hugeicons/core-free-icons/Bookmark01Icon';
import UserCircle from '@hugeicons/core-free-icons/UserCircleIcon';
import Settings01 from '@hugeicons/core-free-icons/Settings01Icon';
import GridView from '@hugeicons/core-free-icons/GridViewIcon';
import ListView from '@hugeicons/core-free-icons/ListViewIcon';
import Favourite from '@hugeicons/core-free-icons/FavouriteIcon';
import Message02 from '@hugeicons/core-free-icons/Message02Icon';
import Share01 from '@hugeicons/core-free-icons/Share01Icon';
import MoreHorizontal from '@hugeicons/core-free-icons/MoreHorizontalIcon';
import ArrowUpRight01 from '@hugeicons/core-free-icons/ArrowUpRight01Icon';
import ArrowLeft01 from '@hugeicons/core-free-icons/ArrowLeft01Icon';
import ArrowRight01 from '@hugeicons/core-free-icons/ArrowRight01Icon';
import ChevronDown from '@hugeicons/core-free-icons/ChevronDownIcon';
import ChevronRight from '@hugeicons/core-free-icons/ChevronRightIcon';
import Cancel01 from '@hugeicons/core-free-icons/Cancel01Icon';
import CheckmarkCircle02 from '@hugeicons/core-free-icons/CheckmarkCircle02Icon';
import Alert02 from '@hugeicons/core-free-icons/Alert02Icon';
import LockKey from '@hugeicons/core-free-icons/LockKeyIcon';
import Note01 from '@hugeicons/core-free-icons/Note01Icon';
import Edit02 from '@hugeicons/core-free-icons/Edit02Icon';
import Copy01 from '@hugeicons/core-free-icons/Copy01Icon';
import Delete02 from '@hugeicons/core-free-icons/Delete02Icon';
import FileImport from '@hugeicons/core-free-icons/FileImportIcon';
import FileExport from '@hugeicons/core-free-icons/FileExportIcon';
import Palette from '@hugeicons/core-free-icons/PaletteIcon';
import ZoomInArea from '@hugeicons/core-free-icons/ZoomInAreaIcon';
import ZoomOutArea from '@hugeicons/core-free-icons/ZoomOutAreaIcon';
import Maximize01 from '@hugeicons/core-free-icons/Maximize01Icon';
import Minimize01 from '@hugeicons/core-free-icons/Minimize01Icon';
import Repeat from '@hugeicons/core-free-icons/RepeatIcon';
import InformationCircle from '@hugeicons/core-free-icons/InformationCircleIcon';
import HelpCircle from '@hugeicons/core-free-icons/HelpCircleIcon';
import Eye from '@hugeicons/core-free-icons/EyeIcon';
import Play from '@hugeicons/core-free-icons/PlayIcon';
import Pause from '@hugeicons/core-free-icons/PauseIcon';
import MusicNote01 from '@hugeicons/core-free-icons/MusicNote01Icon';
import Image01 from '@hugeicons/core-free-icons/Image01Icon';
import Video01 from '@hugeicons/core-free-icons/Video01Icon';
import Folder01 from '@hugeicons/core-free-icons/Folder01Icon';
import Link04 from '@hugeicons/core-free-icons/Link04Icon';
import ChartRelationship from '@hugeicons/core-free-icons/ChartRelationshipIcon';
import DashboardSquare01 from '@hugeicons/core-free-icons/DashboardSquare01Icon';
import Refresh from '@hugeicons/core-free-icons/RefreshIcon';
import Connect from '@hugeicons/core-free-icons/ConnectIcon';
import Notification01 from '@hugeicons/core-free-icons/Notification01Icon';
const icons={'home':Home01,'search':Search01,'add':Add01,'create':AddSquare,'bookmark':Bookmark01,'user':UserCircle,'settings':Settings01,'grid':GridView,'list':ListView,'heart':Favourite,'comment':Message02,'share':Share01,'more':MoreHorizontal,'open':ArrowUpRight01,'back':ArrowLeft01,'next':ArrowRight01,'down':ChevronDown,'right':ChevronRight,'close':Cancel01,'check':CheckmarkCircle02,'warning':Alert02,'lock':LockKey,'note':Note01,'edit':Edit02,'copy':Copy01,'delete':Delete02,'import':FileImport,'export':FileExport,'palette':Palette,'zoom-in':ZoomInArea,'zoom-out':ZoomOutArea,'fit':Maximize01,'minimize':Minimize01,'repost':Repeat,'info':InformationCircle,'help':HelpCircle,'eye':Eye,'play':Play,'pause':Pause,'audio':MusicNote01,'photo':Image01,'video':Video01,'folder':Folder01,'link':Link04,'board':ChartRelationship,'dock':DashboardSquare01,'refresh':Refresh,'connect':Connect,'notification':Notification01};

const ns='http://www.w3.org/2000/svg';
function icon(name){
 const svg=document.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','none');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');svg.setAttribute('class','tl-icon');svg.dataset.icon=name;
 for(const [tag,attrs] of icons[name]||icons.info){const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs)){
  if(k==='key')continue;const attr=k.replace(/[A-Z]/g,m=>'-'+m.toLowerCase());n.setAttribute(attr,k==='strokeWidth'?'1.75':String(v));
 }svg.append(n);}
 return svg;
}
function only(node,name){node.replaceChildren(icon(name));}
function label(node,name,text){node.replaceChildren(icon(name),document.createTextNode(text));node.classList.add('icon-label');}
function decorate(root=document){
 for(const node of root.querySelectorAll('[data-ui-icon]')){
   const name=node.dataset.uiIcon;
   if(node.dataset.iconOnly==='true')only(node,name);
   else if(!node.querySelector(':scope > svg.tl-icon')){node.prepend(icon(name));node.classList.add('icon-label');}
 }
}
window.ThreadloomIcons={icon,only,label,decorate};
decorate();
