import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { io } from 'socket.io-client';
import {
  MoonStar, Search, Plus, MessageCircle, Users, Phone, Bell, Settings2, Video, Mic, PhoneOff, PhoneIncoming,
  Hash, Volume2, ChevronDown, Send, Paperclip, Smile, Palette, Image as ImageIcon,
  Type, Sparkles, Download, Upload, RotateCcw, Menu, X, ArrowLeft, Check,
  SlidersHorizontal, PanelLeftClose, CircleHelp, ShieldCheck, Server, Headphones, UserRound, Camera
} from 'lucide-react';
import './style.css';

// In production the frontend and API share one HTTPS origin; local Vite uses port 3001.
const API = import.meta.env.DEV ? '' : location.origin;
const socket = io(API, { autoConnect: false, auth: { token: localStorage.getItem('lunex-token') || '' } });
const DEFAULT_THEME = {
  accent: '#b56bff', background: '#100c19', panel: '#191426', wallpaper: '',
  bubbleRadius: 18, fontSize: 14, transparency: 100, blur: 0, animations: true
};
const DEFAULT_PROFILE = {
  bio: '', statusText: '', avatarId: '', avatarUrl: '', bannerId: '', bannerUrl: '',
  avatarFrame: 'aurora', bannerMotion: 'slow-zoom', profileAccent: '#b56bff'
};
const PROFILE_FRAME_OPTIONS = [
  { id: 'none', label: 'Без рамки', note: 'Чистый минимализм' },
  { id: 'aurora', label: 'Aurora', note: 'Мягкое свечение' },
  { id: 'neon', label: 'Neon', note: 'Яркий контур' },
  { id: 'gold', label: 'Gold', note: 'Тёплый металл' },
  { id: 'rose', label: 'Rose', note: 'Розовый блеск' },
  { id: 'ice', label: 'Ice', note: 'Холодный свет' }
];
const BANNER_MOTION_OPTIONS = [
  { id: 'none', label: 'Без эффектов', note: 'Без дополнительного движения' },
  { id: 'slow-zoom', label: 'Кинематографично', note: 'Медленный zoom' },
  { id: 'float', label: 'Плавание', note: 'Мягкое движение' },
  { id: 'shimmer', label: 'Перелив', note: 'Световой блик' }
];

function ProfileAvatar({ src, name, frame = 'none', className = 'avatar' }) {
  return <div className={`${className} avatar-framed frame-${frame || 'none'}`}>
    {src ? <img src={src} alt={name ? `Аватар ${name}` : 'Аватар профиля'} /> : <span>{(name || '?').trim().slice(0, 1).toUpperCase()}</span>}
  </div>;
}

function App() {
  const [user, setUser] = useState('');
  const [socketConnected, setSocketConnected] = useState(socket.connected);
  const [userId, setUserId] = useState('');
  const [token, setToken] = useState(() => localStorage.getItem('lunex-token') || '');
  const [authMode, setAuthMode] = useState('login');
  const [authPassword, setAuthPassword] = useState('');
  const [authUsername, setAuthUsername] = useState('');
  const [authLoading, setAuthLoading] = useState(true);
  const [communities, setCommunities] = useState([]);
  const [activeCommunity, setActiveCommunity] = useState('');
  const [activeChannel, setActiveChannel] = useState('general');
  const [messages, setMessages] = useState([]);
  const [dms, setDms] = useState([]);
  const [dmMessages, setDmMessages] = useState([]);
  const [dmDraft, setDmDraft] = useState('');
  const [draft, setDraft] = useState('');
  const [tab, setTab] = useState('chats');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [chatSearch, setChatSearch] = useState('');
  const [chatFolders, setChatFolders] = useState(() => {
    try { return JSON.parse(localStorage.getItem('lunex-chat-folders:' + (localStorage.getItem('lunex-token') || 'guest')) || '[]'); }
    catch { return []; }
  });
  const [chatPrefsScope, setChatPrefsScope] = useState(() => localStorage.getItem('lunex-token') || 'guest');
  const [activeChatFolder, setActiveChatFolder] = useState('all');
  const [chatSort, setChatSort] = useState('recent');
  const [folderDialogOpen, setFolderDialogOpen] = useState(false);
  const [folderName, setFolderName] = useState('');
  const [chatWallpapers, setChatWallpapers] = useState(() => {
    try { return JSON.parse(localStorage.getItem('lunex-chat-wallpapers:' + (localStorage.getItem('lunex-token') || 'guest')) || '{}'); }
    catch { return {}; }
  });
  const [settingsTab, setSettingsTab] = useState('app');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [notifications, setNotifications] = useState(() => { try { return JSON.parse(localStorage.getItem('lunex-notifications:' + (localStorage.getItem('lunex-token') || 'guest')) || '[]').slice(0,50); } catch { return []; } });
  const [theme, setTheme] = useState(() => {
    try { return { ...DEFAULT_THEME, ...JSON.parse(localStorage.getItem('lunex-theme') || '{}') }; }
    catch { return DEFAULT_THEME; }
  });
  const [dm, setDm] = useState(null);
  const [notice, setNotice] = useState('');
  const [newCommunity, setNewCommunity] = useState(false);
  const [newChannel, setNewChannel] = useState(false);
  const [newCategory, setNewCategory] = useState(false);
  const [channelCategory, setChannelCategory] = useState('');
  const [joinCommunityOpen, setJoinCommunityOpen] = useState(false);
  const [inviteCode, setInviteCode] = useState('');
  const [inviteResult, setInviteResult] = useState(null);
  const [membersOpen, setMembersOpen] = useState(false);
  const [roleEditorOpen, setRoleEditorOpen] = useState(false);
  const [roleDrafts, setRoleDrafts] = useState({});
  const [communityMembers, setCommunityMembers] = useState([]);
  const [privateChannel, setPrivateChannel] = useState(false);
  const [channelType, setChannelType] = useState('text');
  const [newDm, setNewDm] = useState(false);
  const [dmUsername, setDmUsername] = useState('');
  const [newName, setNewName] = useState('');
  const [profileName, setProfileName] = useState('');
  const [profile, setProfile] = useState(DEFAULT_PROFILE);
  const [profileDraft, setProfileDraft] = useState(DEFAULT_PROFILE);
  const [profileOpen, setProfileOpen] = useState(false);
  const [viewedProfile, setViewedProfile] = useState(null);
  const [profileTab, setProfileTab] = useState('about');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileBusy, setProfileBusy] = useState('');
  const avatarUploadRef = useRef(null);
  const bannerUploadRef = useRef(null);
  const bottomRef = useRef(null);
  const fileRef = useRef(null);
  const wallpaperRef = useRef(null);
  const chatWallpaperRef = useRef(null);
  const attachmentRef = useRef(null);
  const peerRef = useRef(null);
  const pendingIceRef = useRef([]);
  const pendingLocalIceRef = useRef([]);
  const callTimerRef = useRef(null);
  const localStreamRef = useRef(null);
  const callRef = useRef(null);
  const [callState, setCallState] = useState('idle');
  const [callMode, setCallMode] = useState('audio');
  const [incomingCall, setIncomingCall] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [localStream, setLocalStream] = useState(null);
  const [callMuted, setCallMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const remoteAudioRef = useRef(null);

  useEffect(() => { try { localStorage.setItem('lunex-notifications:' + (token || 'guest'), JSON.stringify(notifications.slice(0,50))); } catch {} }, [notifications]);

  useEffect(() => {
    const scope = token || 'guest';
    if (scope === chatPrefsScope) return;
    try {
      setChatFolders(JSON.parse(localStorage.getItem('lunex-chat-folders:' + scope) || '[]'));
      setChatWallpapers(JSON.parse(localStorage.getItem('lunex-chat-wallpapers:' + scope) || '{}'));
      setChatSort(localStorage.getItem('lunex-chat-sort:' + scope) || 'recent');
      setActiveChatFolder('all');
      setChatPrefsScope(scope);
    } catch {
      setChatFolders([]);
      setChatWallpapers({});
      setChatSort('recent');
      setActiveChatFolder('all');
      setChatPrefsScope(scope);
    }
  }, [token, chatPrefsScope]);

  useEffect(() => {
    const scope = token || 'guest';
    if (scope !== chatPrefsScope) return;
    try {
      localStorage.setItem('lunex-chat-folders:' + scope, JSON.stringify(chatFolders));
      localStorage.setItem('lunex-chat-wallpapers:' + scope, JSON.stringify(chatWallpapers));
      localStorage.setItem('lunex-chat-sort:' + scope, chatSort);
    } catch {
      setNotice('Не удалось сохранить настройки чатов: хранилище браузера заполнено.');
    }
  }, [chatFolders, chatWallpapers, chatSort, token, chatPrefsScope]);

  useEffect(() => {
    const onDmNew = event => {
      const msg = event?.message;
      if (!msg || msg.userId === userId) return;
      setDms(prev => prev.map(c => c.id === event.conversationId ? { ...c, lastMessage: msg.text, time: msg.time } : c));
      setNotifications(prev => [{ id: msg.id, type: 'dm', conversationId: event.conversationId, user: msg.user, text: msg.text || (msg.attachment ? '📎 ' + msg.attachment.name : ''), time: msg.time, read: false }, ...prev.filter(n => n.id !== msg.id)].slice(0,50));
    };
    socket.on('dm:new', onDmNew);
    return () => socket.off('dm:new', onDmNew);
  }, [userId]);

  useEffect(() => {
    const onProfileUpdated = person => {
      if (!person?.id) return;
      setDms(prev => prev.map(item => item.other?.id === person.id ? { ...item, other: person } : item));
      if (person.id === userId) {
        setProfile({ ...DEFAULT_PROFILE, ...person });
        setUser(person.displayName || '');
      }
      setViewedProfile(current => current?.id === person.id ? person : current);
    };
    socket.on('profile:updated', onProfileUpdated);
    return () => socket.off('profile:updated', onProfileUpdated);
  }, [userId]);

  useEffect(() => {
    const onConnect = () => setSocketConnected(true);
    const onDisconnect = () => setSocketConnected(false);
    socket.on('connect', onConnect); socket.on('disconnect', onDisconnect);
    setSocketConnected(socket.connected);
    return () => { socket.off('connect', onConnect); socket.off('disconnect', onDisconnect); };
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (!token) { setAuthLoading(false); return; }
    const headers = { Authorization: `Bearer ${token}` };
    fetch(`${API}/api/me`, { headers }).then(r => { if (!r.ok) throw new Error('session'); return r.json(); }).then(data => {
      if (cancelled) return;
      setUser(data.user.displayName); setUserId(data.user.id); setProfile({ ...DEFAULT_PROFILE, ...data.user }); socket.auth = { token }; if (!socket.connected) socket.connect();
      return fetch(`${API}/api/bootstrap`, { headers }).then(r => r.json()).then(data => {
        if (cancelled) return; setCommunities(data.communities || []);
        const first = data.communities?.[0]; if (first) { setActiveCommunity(first.id); setActiveChannel(first.channels?.[0]?.id || 'general'); }
        return fetch(`${API}/api/dms`, { headers }).then(r => r.ok ? r.json() : []).then(items => { if (!cancelled) setDms(items); });
      });
    }).catch(() => { if (!cancelled) { localStorage.removeItem('lunex-token'); window.LunexAndroid?.logout?.(); setToken(''); setUser(''); setNotice('Сессия завершилась. Войди снова.'); } })
      .finally(() => { if (!cancelled) setAuthLoading(false); });
    const onCommunityChanged = () => {
      fetch(`${API}/api/bootstrap`, { headers }).then(r => r.ok ? r.json() : null).then(data => {
        if (data && !cancelled) setCommunities(data.communities || []);
      }).catch(() => {});
    };
    socket.on('communities:changed', onCommunityChanged);
    const onMessageError = event => setNotice(event.error || 'Не удалось отправить сообщение.');
    socket.on('message:error', onMessageError);
    return () => { cancelled = true; socket.off('communities:changed', onCommunityChanged); socket.off('message:error', onMessageError); };
  }, [token]);

  useEffect(() => {
    if (!activeChannel) return;
    fetch(`${API}/api/messages/${encodeURIComponent(activeChannel)}`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.ok ? r.json() : []).then(setMessages).catch(() => {});
    socket.emit('channel:join', activeChannel);
    const onNew = event => {
      if (event.channelId === activeChannel) setMessages(prev => [...prev, event.message].slice(-500));
    };
    const onDeleted = event => {
      if (event.channelId === activeChannel) setMessages(prev => prev.filter(message=>message.id!==event.messageId));
    };
    socket.on('message:new', onNew); socket.on('message:deleted', onDeleted);
    return () => { socket.off('message:new', onNew); socket.off('message:deleted', onDeleted); };
  }, [activeChannel, token]);

  useEffect(() => {
    if (!dm || !token) { setDmMessages([]); return; }
    fetch(`${API}/api/dms/${encodeURIComponent(dm.id)}/messages`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.ok ? r.json() : []).then(setDmMessages).catch(() => {});
    socket.emit('dm:join', dm.id);
    const onNew = event => { if (event.conversationId === dm.id) setDmMessages(prev => prev.some(m => m.id === event.message.id) ? prev : [...prev, event.message].slice(-500)); };
    socket.on('dm:new', onNew);
    return () => socket.off('dm:new', onNew);
  }, [dm?.id, token]);

  function closeCall(notify = true) {
    const current = callRef.current;
    if (notify && current) socket.emit('call:end', { callId: current.callId, conversationId: current.conversationId });
    try { peerRef.current?.close(); } catch {}
    peerRef.current = null; pendingIceRef.current = []; pendingLocalIceRef.current = [];
    if (callTimerRef.current) clearTimeout(callTimerRef.current); callTimerRef.current = null;
    localStreamRef.current?.getTracks().forEach(track => track.stop());
    localStreamRef.current = null; callRef.current = null;
    setLocalStream(null); setRemoteStream(null); setIncomingCall(null); setCallState('idle'); setCallMuted(false); setCameraOff(false);
  }
  async function createPeer(call, stream) {
    let iceServers = [{ urls: 'stun:stun.l.google.com:19302' }];
    try { const response = await fetch(`${API}/api/call-config`, { headers: { Authorization: `Bearer ${token}` } }); if (response.ok) { const config = await response.json(); if (Array.isArray(config.iceServers) && config.iceServers.length) iceServers = config.iceServers; } } catch {}
    const pc = new RTCPeerConnection({ iceServers });
    peerRef.current = pc;
    stream.getTracks().forEach(track => pc.addTrack(track, stream));
    pc.ontrack = event => setRemoteStream(event.streams[0]);
    pc.onconnectionstatechange = () => {
      if (callRef.current?.callId !== call.callId) return;
      if (pc.connectionState === 'connected') { if (callTimerRef.current) clearTimeout(callTimerRef.current); callTimerRef.current = null; setCallState('connected'); }
      if (pc.connectionState === 'failed') { closeCall(false); setNotice('Соединение звонка потеряно. Проверь сеть или TURN-сервер.'); }
    };
    pc.onicecandidate = event => {
      if (!event.candidate || callRef.current?.callId !== call.callId) return;
      const payload = { callId: call.callId, conversationId: call.conversationId, signal: { candidate: event.candidate } };
      if (callRef.current.initiator && !callRef.current.signalingReady) pendingLocalIceRef.current.push(payload);
      else socket.emit('call:signal', payload);
    };
    return pc;
  }
  async function startCall(mode) {
    if (!dm || callState !== 'idle') return;
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Браузер не поддерживает доступ к микрофону/камере. Открой Lunex по HTTPS.');
      setCallMode(mode); setCallState('calling');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: mode === 'video' });
      localStreamRef.current = stream; setLocalStream(stream);
      const call = { callId: crypto.randomUUID(), conversationId: dm.id, peerId: dm.other?.id, mode, initiator: true, signalingReady: false };
      callRef.current = call;
      const pc = await createPeer(call, stream);
      const offer = await pc.createOffer(); await pc.setLocalDescription(offer);
      socket.emit('call:invite', { ...call, toUserId: call.peerId, offer: pc.localDescription });
      call.signalingReady = true;
      for (const payload of pendingLocalIceRef.current.splice(0)) socket.emit('call:signal', payload);
      callTimerRef.current = setTimeout(() => { if (callRef.current?.callId === call.callId && peerRef.current?.connectionState !== 'connected') { closeCall(true); setNotice('Не удалось дозвониться. Проверь подключение и TURN-сервер.'); } }, 35000);
    } catch (error) { closeCall(false); setNotice(error?.message || 'Не удалось начать звонок. Проверь разрешения микрофона и камеры.'); }
  }
  async function acceptCall() {
    const incoming = incomingCall;
    if (!incoming) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: incoming.mode === 'video' });
      localStreamRef.current = stream; setLocalStream(stream);
      const call = { callId: incoming.callId, conversationId: incoming.conversationId, peerId: incoming.caller.id, mode: incoming.mode, initiator: false, signalingReady: true };
      callRef.current = call; setCallMode(incoming.mode); setCallState('connecting');
      const pc = await createPeer(call, stream);
      await pc.setRemoteDescription(new RTCSessionDescription(incoming.offer));
      for (const item of pendingIceRef.current.filter(item => item.callId === call.callId)) { try { await pc.addIceCandidate(new RTCIceCandidate(item.signal.candidate)); } catch {} }
      pendingIceRef.current = pendingIceRef.current.filter(item => item.callId !== call.callId);
      const answer = await pc.createAnswer(); await pc.setLocalDescription(answer);
      socket.emit('call:accept', { callId: call.callId, conversationId: call.conversationId, answer: pc.localDescription });
      setIncomingCall(null);
    } catch (error) { setNotice(error?.message || 'Не удалось принять звонок.'); closeCall(false); }
  }
  useEffect(() => {
    const onIncoming = event => { if (callRef.current) { socket.emit('call:reject', event); return; } setIncomingCall(event); setCallMode(event.mode); setCallState('incoming'); };
    const onAccepted = async event => { if (callRef.current?.callId !== event.callId || !peerRef.current) return; try { await peerRef.current.setRemoteDescription(new RTCSessionDescription(event.answer)); for (const item of pendingIceRef.current.filter(item => item.callId === event.callId)) { try { await peerRef.current.addIceCandidate(new RTCIceCandidate(item.signal.candidate)); } catch {} } pendingIceRef.current = pendingIceRef.current.filter(item => item.callId !== event.callId); setCallState('connecting'); } catch { setNotice('Не удалось установить соединение звонка.'); closeCall(false); } };
    const onSignal = async event => {
      if (!event.signal?.candidate) return;
      if (callRef.current?.callId !== event.callId || !peerRef.current || !peerRef.current.remoteDescription) { pendingIceRef.current.push(event); if (pendingIceRef.current.length > 100) pendingIceRef.current.shift(); return; }
      try { await peerRef.current.addIceCandidate(new RTCIceCandidate(event.signal.candidate)); } catch { pendingIceRef.current.push(event); }
    };
    const onRejected = event => { if (callRef.current?.callId === event.callId) { closeCall(false); setNotice('Собеседник отклонил звонок.'); } };
    const onEnded = event => { if (callRef.current?.callId === event.callId) { closeCall(false); setNotice('Звонок завершён.'); } };
    socket.on('call:incoming', onIncoming); socket.on('call:accepted', onAccepted); socket.on('call:signal', onSignal); socket.on('call:rejected', onRejected); socket.on('call:ended', onEnded);
    return () => { socket.off('call:incoming', onIncoming); socket.off('call:accepted', onAccepted); socket.off('call:signal', onSignal); socket.off('call:rejected', onRejected); socket.off('call:ended', onEnded); };
  }, []);
  useEffect(() => { if (localVideoRef.current && localStream) localVideoRef.current.srcObject = localStream; }, [localStream, callState]);
  useEffect(() => { if (remoteVideoRef.current && remoteStream) remoteVideoRef.current.srcObject = remoteStream; if (remoteAudioRef.current && remoteStream) remoteAudioRef.current.srcObject = remoteStream; }, [remoteStream, callState]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: theme.animations ? 'smooth' : 'auto' }); }, [messages, dmMessages, theme.animations]);
  useEffect(() => {
    localStorage.setItem('lunex-theme', JSON.stringify(theme));
    document.documentElement.style.setProperty('--accent', theme.accent);
    document.documentElement.style.setProperty('--app-bg', theme.background);
    document.documentElement.style.setProperty('--panel', theme.panel);
    document.documentElement.style.setProperty('--bubble-radius', `${theme.bubbleRadius}px`);
    document.documentElement.style.setProperty('--font-size', `${theme.fontSize}px`);
    document.documentElement.style.setProperty('--panel-alpha', `${theme.transparency / 100}`);
    document.documentElement.style.setProperty('--panel-blur', `${theme.blur}px`);
    document.documentElement.style.setProperty('--wallpaper', theme.wallpaper ? `url("${theme.wallpaper}")` : 'none');
  }, [theme]);

  const community = communities.find(c => c.id === activeCommunity) || communities[0];
  const channel = community?.channels?.find(c => c.id === activeChannel);
  const searchTerm = chatSearch.trim().toLowerCase();
  const visibleDms = dms
    .filter(c => ((c.other?.displayName || '') + ' ' + (c.other?.username || '') + ' ' + (c.lastMessage || '')).toLowerCase().includes(searchTerm))
    .filter(c => activeChatFolder === 'all' || (chatFolders.find(folder => folder.id === activeChatFolder)?.chatIds || []).includes(c.id))
    .sort((a,b) => {
      if (chatSort === 'name') return (a.other?.displayName || a.other?.username || '').localeCompare(b.other?.displayName || b.other?.username || '', 'ru');
      if (chatSort === 'oldest') return new Date(a.time || 0) - new Date(b.time || 0);
      return new Date(b.time || 0) - new Date(a.time || 0);
    });
  const activeChatKey = dm ? 'dm:' + dm.id : 'channel:' + activeChannel;
  const activeChatWallpaper = chatWallpapers[activeChatKey] || '';
  const visibleCommunities = communities.filter(c => `${c.name} ${c.description || ''} ${c.channels.map(ch => ch.name).join(' ')}`.toLowerCase().includes(searchTerm));

  function selectChannel(c, ch) { setActiveCommunity(c.id); setActiveChannel(ch.id); setTab('chats'); setMobileNav(false); setDm(null); }
  async function handleAttachmentChange(e) {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) { setNotice('Файл должен быть меньше 4 МБ.'); return; }
    if (!['image/jpeg','image/png','image/gif','image/webp','application/pdf','text/plain'].includes(file.type)) { setNotice('Поддерживаются JPG, PNG, GIF, WebP, PDF и TXT.'); return; }
    if (!socket.connected) { setNotice('Нет соединения с сервером.'); return; }
    const scope = dm ? 'dm' : 'channel'; const scopeId = dm?.id || activeChannel;
    if (!scopeId || (!dm && channel?.type === 'voice')) { setNotice('Выбери текстовый чат для отправки файла.'); return; }
    try {
      setNotice('Загружаю файл…');
      const query = new URLSearchParams({ scope, id: scopeId, name: file.name, type: file.type });
      const response = await fetch(API + '/api/uploads?' + query.toString(), { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/octet-stream' }, body: file });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) { setNotice(result.error || 'Не удалось загрузить файл.'); return; }
      socket.emit(dm ? 'dm:send' : 'message:send', dm ? { conversationId: dm.id, attachmentId: result.id, text: '' } : { channelId: activeChannel, attachmentId: result.id, text: '' });
      setNotice('Файл отправлен.');
    } catch { setNotice('Ошибка загрузки. Проверь соединение с сервером.'); }
  }
  async function downloadAttachment(attachment) {
    try {
      const response = await fetch(API + '/api/uploads/' + encodeURIComponent(attachment.id), { headers: { Authorization: 'Bearer ' + token } });
      if (!response.ok) { const error = await response.json().catch(() => ({})); setNotice(error.error || 'Не удалось скачать файл.'); return; }
      const url = URL.createObjectURL(await response.blob()); const link = document.createElement('a');
      link.href = url; link.download = attachment.name || 'attachment'; document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
    } catch { setNotice('Не удалось скачать файл.'); }
  }

  function sendDm(e) { e?.preventDefault(); const text = dmDraft.trim(); if (!text || !dm) return; if (!socket.connected) { setNotice('Нет соединения с сервером. Подожди подключения и отправь сообщение ещё раз.'); return; } socket.emit('dm:send', { conversationId: dm.id, text }); setDmDraft(''); }
  async function openDm(e) { e?.preventDefault(); const username = dmUsername.trim().replace(/^@/, ''); if (!username) return; try { const res = await fetch(`${API}/api/dms`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ username }) }); const data = await res.json(); if (!res.ok) { setNotice(data.error || 'Не удалось открыть чат.'); return; } setDms(prev => [data, ...prev.filter(c => c.id !== data.id)]); setDm(data); setActiveChannel(''); setNewDm(false); setDmUsername(''); setTab('chats'); } catch { setNotice('Сервер недоступен.'); } }
  function sendMessage(e) {
    e?.preventDefault();
    const text = draft.trim();
    if (!text || !user || !channel || channel.type === 'voice') return;
    if (!socket.connected) { setNotice('Нет соединения с сервером. Подожди подключения и отправь сообщение ещё раз.'); return; }
    socket.emit('message:send', { channelId: activeChannel, user, text });
    setDraft('');
  }
  async function createCommunity() {
    const name = newName.trim(); if (!name) return;
    try { const res = await fetch(`${API}/api/communities`, { method:'POST', headers:{'Content-Type':'application/json', Authorization:`Bearer ${token}`}, body:JSON.stringify({name}) }); const data = await res.json().catch(()=>({}));
      if (!res.ok) { setNotice(data.error || 'Не удалось создать сообщество.'); return; }
      const c = data; setCommunities(prev => [...prev.filter(item=>item.id!==c.id),c]); setActiveCommunity(c.id); setActiveChannel(c.channels[0].id); setNewCommunity(false); setNewName(''); setNotice('Сообщество создано.');
    } catch { setNotice('Сервер недоступен. Сообщество не создано.'); }
  }
  async function createChannel() {
    const name = newName.trim(); if (!name || !community) return;
    try { const res = await fetch(`${API}/api/communities/${community.id}/channels`, { method:'POST', headers:{'Content-Type':'application/json', Authorization:`Bearer ${token}`}, body:JSON.stringify({name, type:channelType, private:privateChannel, categoryId:channelCategory || null}) }); const data = await res.json().catch(()=>({}));
      if (!res.ok) { setNotice(data.error || 'Не удалось создать канал.'); return; }
      const ch = data; setCommunities(prev=>prev.map(c=>c.id===community.id?{...c,channels:[...c.channels.filter(item=>item.id!==ch.id),ch]}:c)); setActiveChannel(ch.id); setNewChannel(false); setNewName(''); setNotice('Канал создан.');
    } catch { setNotice('Сервер недоступен. Канал не создан.'); }
  }

  async function createCategory() {
    const name = newName.trim(); if (!name || !community) return;
    try {
      const res = await fetch(`${API}/api/communities/${community.id}/categories`, {method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({name})});
      const data = await res.json().catch(()=>({}));
      if (!res.ok) { setNotice(data.error || 'Не удалось создать категорию.'); return; }
      setCommunities(prev=>prev.map(item=>item.id===community.id?{...item,categories:[...(item.categories||[]),data]}:item));
      setNewCategory(false); setNewName(''); setNotice('Категория создана.');
    } catch { setNotice('Сервер недоступен.'); }
  }

  async function communityAction(url, method, body, successMessage) {
    try {
      const res = await fetch(API + url, {method,headers:{Authorization:`Bearer ${token}`,...(body===undefined?{}:{'Content-Type':'application/json'})},...(body===undefined?{}:{body:JSON.stringify(body)})});
      const data = await res.json().catch(()=>({}));
      if (!res.ok) { setNotice(data.error || 'Операция не выполнена.'); return null; }
      setNotice(successMessage); return data;
    } catch { setNotice('Сервер недоступен.'); return null; }
  }
  async function renameCommunity() {
    if (!community || !['owner','admin'].includes(community.myRole)) return;
    const name = window.prompt('Новое название сообщества', community.name);
    if (name == null || !name.trim()) return;
    const data = await communityAction(`/api/communities/${community.id}`,'PATCH',{name},'Сообщество переименовано.');
    if (data) setCommunities(prev=>prev.map(item=>item.id===community.id?data:item));
  }
  async function deleteCommunity() {
    if (!community || community.myRole!=='owner' || !window.confirm(`Удалить сообщество «${community.name}» вместе с его каналами и историей?`)) return;
    const data = await communityAction(`/api/communities/${community.id}`,'DELETE',undefined,'Сообщество удалено.');
    if (!data) return;
    const remaining = communities.filter(item=>item.id!==community.id);
    setCommunities(remaining); setActiveCommunity(remaining[0]?.id || ''); setActiveChannel(remaining[0]?.channels?.[0]?.id || ''); setDm(null);
  }
  async function leaveCommunity() {
    if (!community || !community.ownerId || community.myRole==='owner' || !window.confirm(`Выйти из «${community.name}»?`)) return;
    const data = await communityAction(`/api/communities/${community.id}/members/${userId}`,'DELETE',undefined,'Ты вышел из сообщества.');
    if (!data) return;
    const remaining = communities.filter(item=>item.id!==community.id);
    setCommunities(remaining); setActiveCommunity(remaining[0]?.id || ''); setActiveChannel(remaining[0]?.channels?.[0]?.id || ''); setDm(null);
  }
  async function deleteChannelMessage(message) {
    if (!community || !channel) return;
    const data = await communityAction(`/api/communities/${community.id}/channels/${channel.id}/messages/${message.id}`,'DELETE',undefined,'Сообщение удалено.');
    if (data) setMessages(prev=>prev.filter(item=>item.id!==message.id));
  }
  async function renameChannel(channel) {
    if (!community || !['owner','admin'].includes(community.myRole)) return;
    const name = window.prompt('Новое название канала', channel.name);
    if (name == null || !name.trim()) return;
    const data = await communityAction(`/api/communities/${community.id}/channels/${channel.id}`,'PATCH',{name},'Канал переименован.');
    if (data) setCommunities(prev=>prev.map(item=>item.id===community.id?{...item,channels:item.channels.map(ch=>ch.id===channel.id?{...ch,...data}:ch)}:item));
  }
  async function deleteChannel(channel) {
    if (!community || !['owner','admin'].includes(community.myRole) || !window.confirm(`Удалить канал «${channel.name}» и его историю?`)) return;
    const data = await communityAction(`/api/communities/${community.id}/channels/${channel.id}`,'DELETE',undefined,'Канал удалён.');
    if (!data) return;
    const remainingChannels = community.channels.filter(ch=>ch.id!==channel.id);
    setCommunities(prev=>prev.map(item=>item.id===community.id?{...item,channels:remainingChannels}:item));
    if (activeChannel===channel.id) setActiveChannel(remainingChannels[0]?.id || '');
  }
  async function renameCategory(category) {
    if (!community || !['owner','admin'].includes(community.myRole)) return;
    const name = window.prompt('Новое название категории', category.name);
    if (name == null || !name.trim()) return;
    const data = await communityAction(`/api/communities/${community.id}/categories/${category.id}`,'PATCH',{name},'Категория переименована.');
    if (data) setCommunities(prev=>prev.map(item=>item.id===community.id?{...item,categories:item.categories.map(cat=>cat.id===category.id?data:cat)}:item));
  }
  async function deleteCategory(category) {
    if (!community || !['owner','admin'].includes(community.myRole) || !window.confirm(`Удалить категорию «${category.name}»? Каналы останутся в сообществе.`)) return;
    const data = await communityAction(`/api/communities/${community.id}/categories/${category.id}`,'DELETE',undefined,'Категория удалена.');
    if (!data) return;
    setCommunities(prev=>prev.map(item=>item.id===community.id?{...item,categories:item.categories.filter(cat=>cat.id!==category.id),channels:item.channels.map(ch=>ch.categoryId===category.id?{...ch,categoryId:null}:ch)}:item));
  }
  async function createCommunityInvite() {
    if (!community) return;
    try {
      const res = await fetch(`${API}/api/communities/${community.id}/invites`, { method:'POST', headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'}, body:JSON.stringify({maxUses:0}) });
      const data = await res.json().catch(()=>({}));
      if (!res.ok) { setNotice(data.error || 'Не удалось создать приглашение.'); return; }
      setInviteResult(data); setNotice('Приглашение создано. Передай код человеку, которого хочешь пригласить.');
    } catch { setNotice('Сервер недоступен.'); }
  }
  async function joinCommunityByInvite() {
    const code = inviteCode.trim();
    if (!code) return;
    try {
      const res = await fetch(`${API}/api/invites/${encodeURIComponent(code)}/join`, {method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:'{}'});
      const data = await res.json().catch(()=>({}));
      if (!res.ok) { setNotice(data.error || 'Не удалось присоединиться.'); return; }
      const joined = data.community;
      setCommunities(prev => [...prev.filter(item=>item.id!==joined.id), joined]);
      setActiveCommunity(joined.id); setActiveChannel(joined.channels?.[0]?.id || ''); setDm(null);
      setJoinCommunityOpen(false); setInviteCode(''); setTab('chats'); setNotice(`Ты присоединился к «${joined.name}».`);
    } catch { setNotice('Сервер недоступен.'); }
  }
  async function loadCommunityMembers() {
    if (!community) return;
    try {
      const res = await fetch(`${API}/api/communities/${community.id}/members`, {headers:{Authorization:`Bearer ${token}`}});
      const data = await res.json().catch(()=>[]);
      if (!res.ok) { setNotice(data.error || 'Не удалось загрузить участников.'); return; }
      setCommunityMembers(data); setMembersOpen(true);
    } catch { setNotice('Сервер недоступен.'); }
  }
  async function updateMemberRole(member, roleId) {
    if (!community) return;
    try {
      const res = await fetch(`${API}/api/communities/${community.id}/members/${member.user.id}`, {method:'PATCH',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({roleId})});
      const data = await res.json().catch(()=>({}));
      if (!res.ok) { setNotice(data.error || 'Не удалось изменить роль.'); return; }
      setCommunityMembers(prev=>prev.map(item=>item.user.id===member.user.id?{...item,roleId:data.roleId}:item));
      setNotice('Роль участника изменена.');
    } catch { setNotice('Сервер недоступен.'); }
  }
  async function removeCommunityMember(member) {
    if (!community) return;
    try {
      const res = await fetch(`${API}/api/communities/${community.id}/members/${member.user.id}`, {method:'DELETE',headers:{Authorization:`Bearer ${token}`}});
      const data = await res.json().catch(()=>({}));
      if (!res.ok) { setNotice(data.error || 'Не удалось удалить участника.'); return; }
      setCommunityMembers(prev=>prev.filter(item=>item.user.id!==member.user.id));
      setNotice('Участник удалён из сообщества.');
    } catch { setNotice('Сервер недоступен.'); }
  }


  function openRoleEditor() {
    if (!community) return;
    setRoleDrafts(Object.fromEntries((community.roles || []).filter(role=>role.id!=='owner').map(role=>[role.id, [...(role.permissions || [])]])));
    setRoleEditorOpen(true);
  }
  async function saveRolePermissions(roleId) {
    if (!community) return;
    try {
      const res = await fetch(`${API}/api/communities/${community.id}/roles/${roleId}`, {method:'PATCH',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({permissions:roleDrafts[roleId] || []})});
      const data = await res.json().catch(()=>({}));
      if (!res.ok) { setNotice(data.error || 'Не удалось сохранить права роли.'); return; }
      setCommunities(prev=>prev.map(item=>item.id===community.id?{...item,roles:item.roles.map(role=>role.id===roleId?data:role)}:item));
      setNotice(`Права роли «${data.name}» сохранены.`);
    } catch { setNotice('Сервер недоступен.'); }
  }

  async function login(e) {
    e.preventDefault();
    const payload = authMode === 'register'
      ? { username: authUsername, displayName: profileName, password: authPassword }
      : { username: authUsername, password: authPassword };
    try {
      const response = await fetch(`${API}/api/auth/${authMode}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const data = await response.json();
      if (!response.ok) { setNotice(data.error || 'Не удалось войти.'); return; }
      localStorage.setItem('lunex-token', data.token); window.LunexAndroid?.updateSession?.(data.token, data.user.displayName || ''); setToken(data.token); setUser(data.user.displayName); setUserId(data.user.id); setProfile({ ...DEFAULT_PROFILE, ...data.user });
      setAuthPassword(''); setAuthLoading(false);
    } catch { setNotice('Сервер недоступен. Запусти Lunex на хостинге или компьютере.'); }
  }
  async function logout() {
    closeCall(true);
    try { await fetch(`${API}/api/auth/logout`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } }); } catch {}
    socket.disconnect(); localStorage.removeItem('lunex-token'); window.LunexAndroid?.logout?.(); setToken(''); setUser(''); setUserId(''); setProfile(DEFAULT_PROFILE); setProfileDraft(DEFAULT_PROFILE); setProfileOpen(false); setCommunities([]); setMessages([]); setActiveChannel('');
  }
  function changeTheme(key, value) { setTheme(prev => ({...prev, [key]: value})); }
  function exportTheme() {
    const blob = new Blob([JSON.stringify({ format:'lunex-theme', version:1, theme }, null, 2)], {type:'application/json'});
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'lunex-theme.json'; a.click(); URL.revokeObjectURL(url);
  }
  function importTheme(e) {
    const file = e.target.files?.[0]; if (!file) return;
    if (file.size > 2 * 1024 * 1024) { setNotice('Файл темы больше 2 МБ.'); return; }
    const reader = new FileReader();
    reader.onload = () => { try {
      const parsed = JSON.parse(reader.result); if (parsed.format !== 'lunex-theme' || !parsed.theme) throw new Error();
      setTheme({...DEFAULT_THEME, ...parsed.theme}); setNotice('Тема импортирована.');
    } catch { setNotice('Не удалось прочитать файл темы.'); } };
    reader.readAsText(file); e.target.value = '';
  }
  function chooseWallpaper(e) {
    const file = e.target.files?.[0]; if (!file) return;
    if (!file.type.startsWith('image/')) { setNotice('Выберите файл изображения.'); return; }
    if (file.size > 4 * 1024 * 1024) { setNotice('Изображение должно быть меньше 4 МБ.'); return; }
    const reader = new FileReader(); reader.onload = () => changeTheme('wallpaper', reader.result); reader.readAsDataURL(file); e.target.value = '';
  }
  function persistChatFolders(next) {
    setChatFolders(next);
    try { localStorage.setItem('lunex-chat-folders:' + (token || 'guest'), JSON.stringify(next)); }
    catch { setNotice('Не удалось сохранить папки чатов.'); }
  }
  function createChatFolder() {
    const name = folderName.trim().slice(0, 24);
    if (!name) return;
    if (chatFolders.some(folder => folder.name.toLowerCase() === name.toLowerCase())) {
      setNotice('Папка с таким названием уже есть.');
      return;
    }
    const folder = { id: 'folder-' + Date.now().toString(36), name, chatIds: [] };
    persistChatFolders([...chatFolders, folder]);
    setActiveChatFolder(folder.id);
    setFolderName('');
    setFolderDialogOpen(false);
  }
  function assignChatToFolder(chatId, folderId) {
    const next = chatFolders.map(folder => ({
      ...folder,
      chatIds: folder.id === folderId
        ? [...new Set([...(folder.chatIds || []), chatId])]
        : (folder.chatIds || []).filter(id => id !== chatId)
    }));
    persistChatFolders(next);
  }
  function deleteChatFolder(folderId) {
    persistChatFolders(chatFolders.filter(folder => folder.id !== folderId));
    if (activeChatFolder === folderId) setActiveChatFolder('all');
  }
  function chooseChatWallpaper(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) { setNotice('Для фона выбери файл изображения.'); return; }
    if (file.size > 1200 * 1024) { setNotice('Фон одного чата должен быть меньше 1,2 МБ.'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      const next = { ...chatWallpapers, [activeChatKey]: String(reader.result || '') };
      try {
        localStorage.setItem('lunex-chat-wallpapers:' + (token || 'guest'), JSON.stringify(next));
        setChatWallpapers(next);
        setNotice(dm ? 'Фон личного чата сохранён.' : 'Фон канала сохранён.');
      } catch {
        setNotice('Не удалось сохранить фон. Освободи место в хранилище браузера.');
      }
    };
    reader.readAsDataURL(file);
  }
  function removeChatWallpaper(key) {
    const next = { ...chatWallpapers };
    delete next[key];
    setChatWallpapers(next);
    setNotice('Индивидуальный фон убран.');
  }
  function openProfileEditor() {
    setProfileDraft({ ...DEFAULT_PROFILE, ...profile });
    setProfileTab('about');
    setProfileOpen(true);
    setSettingsOpen(false);
  }
  async function uploadProfileAsset(event, kind) {
    const file = event.target.files?.[0];
    const input = event.target;
    if (!file) return;
    input.value = '';
    const allowed = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowed.includes(file.type)) { setNotice('Выбери JPG, PNG, GIF или WebP.'); return; }
    if (file.size > 4 * 1024 * 1024) { setNotice('Файл профиля должен быть не больше 4 МБ.'); return; }
    const scope = kind === 'avatar' ? 'profile-avatar' : 'profile-banner';
    try {
      setProfileBusy(kind);
      const query = new URLSearchParams({ scope, id: userId, name: file.name, type: file.type });
      const response = await fetch(`${API}/api/uploads?${query}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/octet-stream' },
        body: file
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Не удалось загрузить изображение.');
      const mediaUrl = `${API}${data.url || `/api/uploads/${data.id}`}`;
      setProfileDraft(prev => kind === 'avatar'
        ? { ...prev, avatarId: data.id, avatarUrl: mediaUrl }
        : { ...prev, bannerId: data.id, bannerUrl: mediaUrl });
      setNotice(kind === 'avatar' ? 'Аватар загружен. Сохрани профиль, чтобы применить его.' : 'Обложка загружена. Сохрани профиль, чтобы применить её.');
    } catch (error) {
      setNotice(error?.message || 'Не удалось загрузить изображение профиля.');
    } finally {
      setProfileBusy('');
    }
  }
  async function saveProfile() {
    if (!profileDraft.displayName?.trim()) { setNotice('Укажи отображаемое имя.'); return; }
    try {
      setProfileSaving(true);
      const response = await fetch(`${API}/api/profile`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: profileDraft.displayName.trim(),
          bio: profileDraft.bio || '',
          statusText: profileDraft.statusText || '',
          avatarId: profileDraft.avatarId || '',
          bannerId: profileDraft.bannerId || '',
          avatarFrame: profileDraft.avatarFrame || 'none',
          bannerMotion: profileDraft.bannerMotion || 'none',
          profileAccent: profileDraft.profileAccent || '#b56bff'
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Не удалось сохранить профиль.');
      setProfile({ ...DEFAULT_PROFILE, ...data.user });
      setUser(data.user.displayName);
      setProfileOpen(false);
      setNotice('Профиль обновлён — изменения видны другим пользователям Lunex.');
    } catch (error) {
      setNotice(error?.message || 'Не удалось сохранить профиль.');
    } finally {
      setProfileSaving(false);
    }
  }

  if (authLoading) return <div className="login-wrap"><div className="login-card"><div className="brand-mark"><MoonStar size={34}/></div><h1>LUNEX</h1><p>Подключаем защищённую сессию…</p></div></div>;
  if (!user) return <div className="login-wrap"><form className="login-card" onSubmit={login}><div className="brand-mark"><MoonStar size={34}/></div><h1>LUNEX</h1><p>Чаты и сообщества. Твоё пространство.</p><div className="auth-tabs"><button type="button" className={authMode==='login'?'picked':''} onClick={()=>setAuthMode('login')}>Войти</button><button type="button" className={authMode==='register'?'picked':''} onClick={()=>setAuthMode('register')}>Создать аккаунт</button></div><label>Логин</label><input autoComplete="username" required minLength="3" maxLength="24" value={authUsername} onChange={e=>setAuthUsername(e.target.value)} placeholder="например, lunex_user" />{authMode==='register' && <><label>Отображаемое имя</label><input autoComplete="nickname" required maxLength="32" value={profileName} onChange={e=>setProfileName(e.target.value)} placeholder="Как тебя будут видеть" /></>}<label>Пароль (минимум 10 символов)</label><input type="password" autoComplete={authMode==='register'?'new-password':'current-password'} required minLength={10} maxLength={128} value={authPassword} onChange={e=>setAuthPassword(e.target.value)} placeholder="Пароль" /><button className="primary wide" disabled={!authUsername.trim() || authPassword.length < 10 || (authMode==='register'&&!profileName.trim())}>{authMode==='register'?'Создать аккаунт':'Войти в Lunex'} <span>→</span></button><small>Аккаунты хранятся на сервере Lunex. Используй уникальный пароль.</small></form></div>;

  return <div className="app-shell">
    <aside className={`rail ${mobileNav ? 'show' : ''}`}>
      <div className="rail-logo"><MoonStar size={24}/></div>
      <button className={`rail-item ${tab==='chats'?'active':''}`} title="Чаты" onClick={()=>{setTab('chats');setDm(null);setMobileNav(false)}}><MessageCircle/></button>
      <button className={`rail-item ${tab==='communities'?'active':''}`} title="Сообщества" onClick={()=>{setTab('communities');setDm(null);setMobileNav(false)}}><Users/></button>
      <button className={`rail-item ${tab==='calls'?'active':''}`} title="Звонки" onClick={()=>{setTab('calls');setDm(null);setMobileNav(false)}}><Phone/></button>
      <button className={`rail-item ${tab==='notifications'?'active':''}`} title="Уведомления" onClick={()=>{setTab('notifications');setDm(null);setMobileNav(false)}}><Bell/>{notifications.some(n=>!n.read)&&<span className="rail-notification-dot"/>}</button>
      <div className="rail-spacer"/>
      <button className="rail-item" title="Настройки" onClick={()=>{setSettingsTab('app');setSettingsOpen(true);setMobileNav(false)}}><Settings2/></button>
      <button className="rail-avatar-button" title="Мой профиль" onClick={openProfileEditor}>
        <ProfileAvatar src={profile.avatarUrl} name={user} frame={profile.avatarFrame} className="rail-avatar"/>
      </button>
    </aside>

    <aside className={`sidebar ${mobileNav ? 'show' : ''}`}>
      <header className="sidebar-header"><div><div className="brand">LUNEX <span className={`online-dot ${socketConnected?'connected':'offline'}`} title={socketConnected?'Соединение с сервером активно':'Нет соединения с сервером'}/></div><div className="muted tiny">Твоё цифровое пространство</div></div><button className="icon-btn" onClick={()=>setNewCommunity(true)} title="Создать сообщество"><Plus/></button></header>
      <div className="search-box"><Search size={16}/><input value={chatSearch} onChange={e=>setChatSearch(e.target.value)} placeholder="Поиск чатов и каналов"/></div>
      <nav className="mobile-tabs" aria-label="Навигация"><button className={tab==='chats'?'active':''} onClick={()=>{setTab('chats');setDm(null);setMobileNav(false)}}><MessageCircle size={16}/>Чаты</button><button className={tab==='communities'?'active':''} onClick={()=>{setTab('communities');setDm(null);setMobileNav(false)}}><Users size={16}/>Сообщества</button><button className={tab==='calls'?'active':''} onClick={()=>{setTab('calls');setDm(null);setMobileNav(false)}}><Phone size={16}/>Звонки</button><button className={tab==='notifications'?'active':''} onClick={()=>{setTab('notifications');setDm(null);setMobileNav(false)}}><Bell size={16}/>Уведомления{notifications.some(n=>!n.read)&&<i className="mobile-unread-dot"/>}</button></nav>
      {tab === 'chats' && <>
        <div className="section-heading"><span>ЛИЧНЫЕ ЧАТЫ</span><div className="section-tools"><button className="tiny-icon" title="Новая папка чатов" onClick={()=>setFolderDialogOpen(true)}><Plus size={15}/></button><button className="tiny-icon" title="Новый личный чат" onClick={()=>setNewDm(true)}><MessageCircle size={15}/></button></div></div>
        <div className="chat-folder-list">
          <button className={activeChatFolder==='all'?'active':''} onClick={()=>setActiveChatFolder('all')}>Все</button>
          {chatFolders.map(folder=><div className="chat-folder-chip" key={folder.id}><button className={activeChatFolder===folder.id?'active':''} onClick={()=>setActiveChatFolder(folder.id)}>{folder.name}<small>{(folder.chatIds || []).length}</small></button><button className="folder-delete" title={"Удалить папку «" + folder.name + "»"} onClick={()=>deleteChatFolder(folder.id)}>×</button></div>)}
        </div>
        <div className="chat-sort-row"><span>Сортировка</span><select data-testid="chat-sort-select" aria-label="Сортировка чатов" value={chatSort} onChange={e=>{setChatSort(e.target.value);try{localStorage.setItem('lunex-chat-sort:'+(token||'guest'),e.target.value)}catch{}}}><option value="recent">Сначала новые</option><option value="oldest">Сначала старые</option><option value="name">По имени</option></select></div>
        {visibleDms.map(c=><div className="dm-list-entry" key={c.id}><button className={"dm-row " + (dm?.id===c.id ? "selected" : "")} onClick={()=>{setDm(c);setActiveChannel('');setMobileNav(false)}}><ProfileAvatar src={c.other?.avatarUrl} name={c.other?.displayName || c.other?.username} frame={c.other?.avatarFrame} /><div className="row-main"><strong>{c.other?.displayName || 'Пользователь'}</strong><span>{c.lastMessage || ('@' + (c.other?.username || ''))}</span></div><small>{c.time ? new Date(c.time).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}) : ''}</small></button><select data-testid="dm-folder-select" className="dm-folder-select" aria-label={"Папка чата " + (c.other?.displayName || c.other?.username || '')} value={chatFolders.find(folder=>(folder.chatIds || []).includes(c.id))?.id || ''} onChange={e=>assignChatToFolder(c.id,e.target.value)}><option value="">Без папки</option>{chatFolders.map(folder=><option value={folder.id} key={folder.id}>{folder.name}</option>)}</select></div>)}
        {visibleDms.length===0 && <div className="folder-empty">{activeChatFolder==="all" ? "Личных чатов пока нет. Нажми «+», чтобы начать переписку." : "В этой папке пока нет чатов. Назначь диалог в неё через меню справа от чата."}</div>}
        <div className="section-heading"><span>СООБЩЕСТВА</span><button className="tiny-icon" onClick={()=>setNewCommunity(true)}><Plus size={15}/></button></div>
        {visibleCommunities.map(c=><div key={c.id} className="community-block"><button className={`community-title ${activeCommunity===c.id?'chosen':''}`} onClick={()=>setActiveCommunity(c.id)}><span className="community-icon">{c.name.slice(0,1).toUpperCase()}</span><span>{c.name}</span><ChevronDown size={14}/></button>{(activeCommunity===c.id || tab==='communities') && <>{(c.categories || []).map(category=><div className="channel-category" key={category.id}><div className="category-heading"><span className="category-label">{category.name}</span>{community?.id===c.id && ['owner','admin'].includes(c.myRole) && <span className="category-actions"><button title="Переименовать категорию" onClick={()=>renameCategory(category)}>✎</button><button title="Удалить категорию" onClick={()=>deleteCategory(category)}>×</button></span>}</div>{c.channels.filter(ch=>ch.categoryId===category.id).map(ch=><div className="channel-row-wrap" key={ch.id}><button className={`channel-row ${activeChannel===ch.id?'chosen':''}`} onClick={()=>selectChannel(c,ch)}>{ch.type==='voice'?<Volume2 size={15}/>:<Hash size={15}/>}<span>{ch.name}</span></button>{community?.id===c.id && ['owner','admin'].includes(c.myRole) && <span className="channel-actions"><button title="Переименовать канал" onClick={()=>renameChannel(ch)}>✎</button><button title="Удалить канал" onClick={()=>deleteChannel(ch)}>×</button></span>}</div>)}</div>)}{c.channels.filter(ch=>!ch.categoryId || !(c.categories || []).some(category=>category.id===ch.categoryId)).map(ch=><div className="channel-row-wrap" key={ch.id}><button className={`channel-row ${activeChannel===ch.id?'chosen':''}`} onClick={()=>selectChannel(c,ch)}>{ch.type==='voice'?<Volume2 size={15}/>:<Hash size={15}/>}<span>{ch.name}</span></button>{community?.id===c.id && ['owner','admin'].includes(c.myRole) && <span className="channel-actions"><button title="Переименовать канал" onClick={()=>renameChannel(ch)}>✎</button><button title="Удалить канал" onClick={()=>deleteChannel(ch)}>×</button></span>}</div>)}</>}</div>)}
        {community && <>{community.ownerId && ['owner','admin'].includes(community.myRole) && <><button className="add-channel" onClick={()=>{setNewChannel(true);setChannelCategory('')}}><Plus size={15}/> Добавить канал</button><button className="add-channel" onClick={()=>{setNewCategory(true);setNewName('')}}><Plus size={15}/> Добавить категорию</button><div className="community-tools"><button className="add-channel" onClick={createCommunityInvite}>Пригласить</button><button className="add-channel" onClick={loadCommunityMembers}>Участники</button><button className="add-channel" onClick={renameCommunity}>Переименовать</button>{community.myRole==='owner' && <><button className="add-channel" onClick={openRoleEditor}>Права ролей</button><button className="add-channel" onClick={deleteCommunity}>Удалить сообщество</button></>}{community.myRole!=='owner' && <button className="add-channel" onClick={leaveCommunity}>Выйти из сообщества</button>}</div></>}</>}
      </>}
      {tab === 'communities' && <div className="community-browser"><div className="section-label">ТВОИ СООБЩЕСТВА</div>{communities.map(c=><button className="browse-card" key={c.id} onClick={()=>{setActiveCommunity(c.id);setTab('chats')}}><div className="community-icon big">{c.name.slice(0,1)}</div><div><strong>{c.name}</strong><p>{c.description}</p><small>{c.channels.length} каналов{c.memberCount == null ? '' : ` · ${c.memberCount} участников`} · {c.myRole || 'участник'}</small></div></button>)}<button className="primary wide" onClick={()=>setNewCommunity(true)}><Plus size={16}/> Создать сообщество</button><button className="secondary wide" onClick={()=>setJoinCommunityOpen(true)}>Присоединиться по приглашению</button></div>}
      {tab === 'calls' && <div className="empty-pane"><Phone/><h3>Звонки</h3><p>Выбери собеседника ниже, чтобы начать аудио- или видеозвонок.</p>{visibleDms.length===0 ? <small>Сначала создай личный чат.</small> : visibleDms.map(c=><div className="call-contact" key={c.id}><div className="avatar">{(c.other?.displayName||'?').slice(0,1).toUpperCase()}</div><div className="row-main"><strong>{c.other?.displayName||'Пользователь'}</strong><span>@{c.other?.username||''}</span></div><button className="icon-btn" title="Голосовой звонок" onClick={()=>{setDm(c);setActiveChannel('');setTab('chats');setNotice('Чат открыт. Нажми на трубку или камеру вверху, чтобы позвонить.')}}><Phone size={18}/></button><button className="icon-btn" title="Видеозвонок" onClick={()=>{setDm(c);setActiveChannel('');setTab('chats');setNotice('Чат открыт. Нажми на трубку или камеру вверху, чтобы позвонить.')}}><Video size={18}/></button></div>)}</div>}
      {tab === 'notifications' && <div className="empty-pane"><Bell/><h3>Уведомления</h3><p>Здесь будут упоминания и события сообществ.</p></div>}
      <footer className="profile-footer">
        <button className="profile-open" onClick={openProfileEditor} title="Открыть профиль">
          <ProfileAvatar src={profile.avatarUrl} name={user} frame={profile.avatarFrame} className="avatar self"/>
          <span className="row-main"><strong>{user}</strong><span>{profile.statusText || 'Мой профиль · настроить'}</span></span>
        </button>
        <button className="icon-btn" title="Выйти" onClick={logout}><ArrowLeft size={18}/></button>
        <button className="icon-btn" title="Настройки" onClick={()=>{setSettingsTab('app');setSettingsOpen(true)}}><Settings2 size={18}/></button>
      </footer>
    </aside>

    <main className="main-pane">
      {dm ? <><header className="chat-header"><button className="mobile-menu" onClick={()=>setMobileNav(!mobileNav)}><Menu/></button><button type="button" className="profile-link" title="Посмотреть профиль" onClick={()=>setViewedProfile(dm.other)}><ProfileAvatar src={dm.other?.avatarUrl} name={dm.other?.displayName || dm.other?.username} frame={dm.other?.avatarFrame}/></button><div className="channel-meta"><strong>{dm.other?.displayName || 'Личный чат'}</strong><span>@{dm.other?.username || ''} · {dm.other?.statusText || 'личная переписка'}</span></div><div className="header-actions"><button className="icon-btn chat-wallpaper-btn" title="Фон этого чата" onClick={()=>chatWallpaperRef.current?.click()}><ImageIcon size={18}/></button>{activeChatWallpaper && <button className="icon-btn" title="Убрать индивидуальный фон" onClick={()=>removeChatWallpaper(activeChatKey)}><RotateCcw size={17}/></button>}<button className="icon-btn" title="Голосовой звонок" disabled={callState!=='idle'} onClick={()=>startCall('audio')}><Phone size={19}/></button><button className="icon-btn" title="Видеозвонок" disabled={callState!=='idle'} onClick={()=>startCall('video')}><Video size={19}/></button></div></header><div className="messages" style={{"--wallpaper":activeChatWallpaper?`url("${activeChatWallpaper}")`:theme.wallpaper?`url("${theme.wallpaper}")`:"none"}}>{dmMessages.length===0 && <div className="date-divider"><span>НАЧАЛО ЛИЧНОЙ ПЕРЕПИСКИ</span></div>}{dmMessages.map(m=><article className={`message ${m.userId===userId?'own':''}`} key={m.id}><div className="avatar">{(m.user || '?').slice(0,1).toUpperCase()}</div><div className="message-body"><div className="message-heading"><strong>{m.user}</strong><time>{new Date(m.time).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</time></div><div className="bubble">{m.text}{m.attachment && <button type="button" className="attachment-chip" onClick={()=>downloadAttachment(m.attachment)}><Paperclip size={15}/><span>{m.attachment.name}</span><small>{Math.max(1,Math.round(m.attachment.size/1024))} КБ · скачать</small></button>}</div></div></article>)}<div ref={bottomRef}/></div><form className="composer" onSubmit={sendDm}><button type="button" className="icon-btn attach" title="Прикрепить файл" onClick={()=>attachmentRef.current?.click()}><Paperclip/></button><input value={dmDraft} onChange={e=>setDmDraft(e.target.value)} placeholder={`Сообщение для ${dm.other?.displayName || 'пользователя'}…`} maxLength={4000}/><button className="send-btn" disabled={!dmDraft.trim()} title="Отправить"><Send size={18}/></button></form></> :
      tab === 'communities' ? <div className="directory-page"><header className="directory-heading"><div><span className="eyebrow">LUNEX / ПРОСТРАНСТВА</span><h1>Сообщества</h1><p>Выбери пространство и открой нужный канал.</p></div><button className="primary" onClick={()=>setNewCommunity(true)}><Plus size={16}/> Создать</button></header>{visibleCommunities.length===0 ? <div className="directory-empty">Ничего не найдено по запросу «{chatSearch}».</div> : <div className="directory-grid">{visibleCommunities.map(c=><article className="directory-card" key={c.id}><div className="directory-card-top"><div className="community-icon big">{c.name.slice(0,1).toUpperCase()}</div><div><h3>{c.name}</h3><p>{c.description || 'Сообщество Lunex'}</p></div></div><div className="directory-channels">{c.channels.map(ch=><button key={ch.id} onClick={()=>selectChannel(c,ch)}><span>{ch.type==='voice'?<Volume2 size={15}/>:<Hash size={15}/>} {ch.name}</span><ArrowLeft size={14}/></button>)}</div><footer>{c.channels.length} каналов</footer></article>)}</div>}</div> : tab === 'calls' ? <div className="directory-page"><header className="directory-heading"><div><span className="eyebrow">LUNEX / СВЯЗЬ</span><h1>Звонки</h1><p>Начни голосовой или видеозвонок из личного чата.</p></div><button className="primary" onClick={()=>setNewDm(true)}><Plus size={16}/> Новый чат</button></header>{visibleDms.length===0 ? <div className="directory-empty">Пока нет личных чатов. Создай чат, чтобы позвонить.</div> : <div className="call-directory">{visibleDms.map(c=><article className="call-directory-row" key={c.id}><div className="avatar">{(c.other?.displayName||'?').slice(0,1).toUpperCase()}</div><div className="row-main"><strong>{c.other?.displayName||'Пользователь'}</strong><span>@{c.other?.username||''}</span></div><button className="secondary" onClick={()=>{setDm(c);setActiveChannel('');setTab('chats');setNotice('Чат открыт. Нажми на трубку или камеру вверху, чтобы позвонить.')}}><MessageCircle size={16}/> Открыть чат</button></article>)}</div>}</div> : tab === 'notifications' ? <div className="directory-page"><header className="directory-heading"><div><span className="eyebrow">LUNEX / ВХОДЯЩИЕ</span><h1>Уведомления</h1><p>Новые личные сообщения на этом устройстве.</p></div><button className="secondary" onClick={()=>setNotifications(prev=>prev.map(n=>({...n,read:true})))}>Отметить прочитанными</button></header>{notifications.length===0?<div className="directory-empty">Пока новых уведомлений нет. Когда придёт личное сообщение, оно появится здесь.</div>:<div className="notification-list">{notifications.map(n=><button className={`notification-item ${n.read?'read':'unread'}`} key={n.id} onClick={()=>{const c=dms.find(c=>c.id===n.conversationId);if(c){setDm(c);setActiveChannel('');setTab('chats');setNotifications(prev=>prev.map(item=>item.id===n.id?{...item,read:true}:item));}else setNotice('Чат больше недоступен.');}}><span className="notification-avatar"><MessageCircle size={17}/></span><span className="notification-copy"><strong>{n.user} отправил сообщение</strong><span>{n.text}</span><time>{new Date(n.time).toLocaleString()}</time></span>{!n.read&&<span className="notification-unread-dot"/>}</button>)}</div>}</div> :
      <><header className="chat-header"><button className="mobile-menu" onClick={()=>setMobileNav(!mobileNav)}><Menu/></button><div className="channel-hash">{channel?.type==='voice'?<Volume2/>:<Hash/>}</div><div className="channel-meta"><strong>{channel?.name || 'Выбери канал'}</strong><span>{community?.name || 'Сообщество'} · общий канал</span></div><div className="header-actions"><button className="icon-btn chat-wallpaper-btn" title="Фон этого канала" onClick={()=>chatWallpaperRef.current?.click()}><ImageIcon size={18}/></button>{activeChatWallpaper && <button className="icon-btn" title="Убрать индивидуальный фон" onClick={()=>removeChatWallpaper(activeChatKey)}><RotateCcw size={17}/></button>}<button className="icon-btn" title="Поиск чатов и каналов" onClick={()=>{setTab('chats');setDm(null);setMobileNav(true);document.querySelector('.search-box input')?.focus()}}><Search/></button><button className="icon-btn" title="Настроить оформление" onClick={()=>setSettingsOpen(true)}><Palette/></button><button className="icon-btn" title="Информация о канале" onClick={()=>setNotice(`${community?.name || 'Сообщество'} · ${channel?.name || 'Канал'} · ${community?.channels?.length || 0} каналов. Список участников пока не реализован.`)}><Users/></button></div></header>
        {channel?.type==='voice' ? <div className="chat-empty"><Headphones size={42}/><h2>{channel.name}</h2><p>Голосовой канал пока представлен как интерфейс. Передача аудио ещё не реализована.</p></div> :
        <><div className="messages" style={{"--wallpaper":activeChatWallpaper?`url("${activeChatWallpaper}")`:theme.wallpaper?`url("${theme.wallpaper}")`:"none"}}>
          <div className="date-divider"><span>НАЧАЛО ПЕРЕПИСКИ</span></div>
          {messages.map(m=><article className={`message ${m.user===user?'own':''}`} key={m.id}><div className={`avatar ${m.system?'system':''}`}>{m.user.slice(0,1).toUpperCase()}</div><div className="message-body"><div className="message-heading"><strong>{m.user}</strong>{m.system&&<span className="bot-tag">BOT</span>}<time>{new Date(m.time).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</time>{!m.system && (m.userId===userId || community?.myRole==='owner' || (community?.roles?.find(role=>role.id===community.myRole)?.permissions || []).includes('manage_messages')) && <button className="message-delete" title="Удалить сообщение" onClick={()=>deleteChannelMessage(m)}>×</button>}</div><div className="bubble">{m.text}</div></div></article>)}
          <div ref={bottomRef}/></div>
        <form className="composer" onSubmit={sendMessage}><button type="button" className="icon-btn attach" title="Прикрепить файл" onClick={()=>attachmentRef.current?.click()}><Paperclip/></button><input value={draft} onChange={e=>setDraft(e.target.value)} placeholder={`Написать в #${channel?.name || 'канал'}…`} maxLength={4000}/><div className="emoji-wrap"><button type="button" className="icon-btn" title="Вставить эмодзи" onClick={()=>setEmojiOpen(v=>!v)}><Smile/></button>{emojiOpen && <div className="emoji-popover">{['😀','😂','🥹','😍','😎','😭','🤔','👍','❤️','🔥','🎉','👀','✨','🌙','💜','🙌'].map(emoji=><button type="button" key={emoji} onClick={()=>{setDraft(v=>v+emoji);setEmojiOpen(false)}}>{emoji}</button>)}</div>}</div><button className="send-btn" disabled={!draft.trim()} title="Отправить"><Send size={18}/></button></form></>}
      </>}
    </main>

    <nav className={"mobile-bottom-nav" + (mobileNav ? " menu-open" : "")} aria-label="Основная навигация">
      <button className={tab==='chats'?'active':''} onClick={()=>{setTab('chats');setDm(null);setMobileNav(true)}}><MessageCircle size={19}/><span>Чаты</span></button>
      <button className={tab==='communities'?'active':''} onClick={()=>{setTab('communities');setDm(null);setMobileNav(false)}}><Users size={19}/><span>Сообщества</span></button>
      <button className={tab==='calls'?'active':''} onClick={()=>{setTab('calls');setDm(null);setMobileNav(false)}}><Phone size={19}/><span>Звонки</span></button>
      <button className={tab==='notifications'?'active':''} onClick={()=>{setTab('notifications');setDm(null);setMobileNav(false)}}><Bell size={19}/><span>Уведомления</span>{notifications.some(n=>!n.read)&&<i className="mobile-unread-dot"/>}</button>
      <button className={settingsOpen?'active':''} onClick={()=>{setSettingsTab('app');setSettingsOpen(true);setMobileNav(false)}}><Settings2 size={19}/><span>Настройки</span></button>
    </nav>

    {viewedProfile && <div className="settings-backdrop profile-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setViewedProfile(null)}}>
      <section className="settings-modal profile-modal profile-view-modal" role="dialog" aria-modal="true" aria-labelledby="viewed-profile-title">
        <header><div><span className="eyebrow">LUNEX / PROFILE</span><h2 id="viewed-profile-title">Профиль пользователя</h2><p>Публичная карточка аккаунта.</p></div><button className="icon-btn" aria-label="Закрыть профиль" onClick={()=>setViewedProfile(null)}><X/></button></header>
        <div className="profile-content">
          <div className="profile-preview" style={{'--profile-accent':viewedProfile.profileAccent || '#b56bff'}}>
            <div className={`profile-cover motion-${viewedProfile.bannerMotion || 'none'}`} style={{'--profile-cover':viewedProfile.bannerUrl ? `url("${viewedProfile.bannerUrl}")` : 'none'}}><span className="profile-cover-label">LUNEX MEMBER</span></div>
            <div className="profile-preview-body">
              <ProfileAvatar src={viewedProfile.avatarUrl} name={viewedProfile.displayName || viewedProfile.username} frame={viewedProfile.avatarFrame} className="profile-avatar-frame"/>
              <div className="profile-preview-info">
                <strong>{viewedProfile.displayName || viewedProfile.username}</strong>
                <span>@{viewedProfile.username || 'unknown'}{viewedProfile.statusText ? ` · ${viewedProfile.statusText}` : ''}</span>
                <p>{viewedProfile.bio || 'Пользователь пока ничего не рассказал о себе.'}</p>
              </div>
            </div>
          </div>
        </div>
        <footer><span>Профиль Lunex</span><button className="primary" onClick={()=>setViewedProfile(null)}>Закрыть</button></footer>
      </section>
    </div>}
    {profileOpen && <div className="settings-backdrop profile-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setProfileOpen(false)}}>
      <section className="settings-modal profile-modal" role="dialog" aria-modal="true" aria-labelledby="profile-title">
        <header>
          <div><span className="eyebrow">LUNEX / PERSONAL SPACE</span><h2 id="profile-title">Твой профиль</h2><p>Оформи страницу так, чтобы она выглядела именно твоей.</p></div>
          <button className="icon-btn" aria-label="Закрыть профиль" onClick={()=>setProfileOpen(false)}><X/></button>
        </header>
        <div className="profile-content">
          <div className="profile-preview" style={{'--profile-accent':profileDraft.profileAccent || '#b56bff'}}>
            <div className={`profile-cover motion-${profileDraft.bannerMotion || 'none'}`} style={{'--profile-cover':profileDraft.bannerUrl ? `url("${profileDraft.bannerUrl}")` : 'none'}}>
              <span className="profile-cover-label">YOUR SPACE · LUNEX</span>
            </div>
            <div className="profile-preview-body">
              <ProfileAvatar src={profileDraft.avatarUrl} name={profileDraft.displayName || user} frame={profileDraft.avatarFrame} className="profile-avatar-frame"/>
              <div className="profile-preview-info">
                <strong>{profileDraft.displayName || user}</strong>
                <span>@{profileDraft.username || profile.username || 'username'}{profileDraft.statusText ? ` · ${profileDraft.statusText}` : ''}</span>
                <p>{profileDraft.bio || 'Здесь будет твоя короткая биография. Добавь пару слов о себе.'}</p>
              </div>
            </div>
          </div>
          <nav className="profile-tabs" aria-label="Разделы профиля">
            <button className={profileTab==='about'?'active':''} onClick={()=>setProfileTab('about')}>Основное</button>
            <button className={profileTab==='design'?'active':''} onClick={()=>setProfileTab('design')}>Оформление</button>
          </nav>
          {profileTab === 'about' ? <>
            <section className="profile-settings-section">
              <div className="profile-section-heading"><div><strong>Информация</strong><span>Имя, статус и несколько слов о себе</span></div><UserRound size={18}/></div>
              <label className="profile-field"><span>Отображаемое имя</span><input value={profileDraft.displayName ?? user} maxLength="32" onChange={e=>setProfileDraft(prev=>({...prev,displayName:e.target.value}))} placeholder="Как тебя будут видеть"/></label>
              <label className="profile-field"><span>Статус</span><input value={profileDraft.statusText || ''} maxLength="48" onChange={e=>setProfileDraft(prev=>({...prev,statusText:e.target.value}))} placeholder="Например: в потоке ✦"/></label>
              <label className="profile-field"><span>О себе <small>{(profileDraft.bio || '').length}/160</small></span><textarea value={profileDraft.bio || ''} maxLength="160" rows="3" onChange={e=>setProfileDraft(prev=>({...prev,bio:e.target.value}))} placeholder="Расскажи о себе — коротко и по-своему."/></label>
            </section>
          </> : <>
            <section className="profile-settings-section">
              <div className="profile-section-heading"><div><strong>Аватар и обложка</strong><span>Статичные картинки и анимированные GIF / WebP</span></div><ImageIcon size={18}/></div>
              <input ref={avatarUploadRef} hidden type="file" accept="image/jpeg,image/png,image/gif,image/webp" onChange={e=>uploadProfileAsset(e,'avatar')}/>
              <input ref={bannerUploadRef} hidden type="file" accept="image/jpeg,image/png,image/gif,image/webp" onChange={e=>uploadProfileAsset(e,'banner')}/>
              <div className="profile-upload-grid">
                <article className="profile-upload-card">
                  <div className="profile-upload-preview avatar-upload-preview"><ProfileAvatar src={profileDraft.avatarUrl} name={profileDraft.displayName || user} frame={profileDraft.avatarFrame} className="profile-avatar-frame"/></div>
                  <div><strong>Аватар</strong><span>Квадратное изображение, GIF или WebP</span></div>
                  <div className="button-row"><button type="button" className="secondary" disabled={profileBusy==='avatar'} onClick={()=>avatarUploadRef.current?.click()}><ImageIcon size={15}/>{profileBusy==='avatar'?'Загрузка…':'Выбрать'}</button><button type="button" className="text-button" onClick={()=>setProfileDraft(prev=>({...prev,avatarId:'',avatarUrl:''}))}>Убрать</button></div>
                </article>
                <article className="profile-upload-card">
                  <div className="profile-upload-preview banner-upload-preview" style={{'--profile-cover':profileDraft.bannerUrl ? `url("${profileDraft.bannerUrl}")` : 'none'}}><span>Обложка</span></div>
                  <div><strong>Шапка профиля</strong><span>Широкое изображение, GIF или WebP</span></div>
                  <div className="button-row"><button type="button" className="secondary" disabled={profileBusy==='banner'} onClick={()=>bannerUploadRef.current?.click()}><ImageIcon size={15}/>{profileBusy==='banner'?'Загрузка…':'Выбрать'}</button><button type="button" className="text-button" onClick={()=>setProfileDraft(prev=>({...prev,bannerId:'',bannerUrl:''}))}>Убрать</button></div>
                </article>
              </div>
            </section>
            <section className="profile-settings-section">
              <div className="profile-section-heading"><div><strong>Рамка аватара</strong><span>Подбери контур под настроение</span></div><Sparkles size={18}/></div>
              <div className="profile-choice-grid">
                {PROFILE_FRAME_OPTIONS.map(option=><button type="button" key={option.id} className={`profile-choice ${profileDraft.avatarFrame===option.id?'selected':''}`} onClick={()=>setProfileDraft(prev=>({...prev,avatarFrame:option.id}))}>
                  <ProfileAvatar src={profileDraft.avatarUrl} name={profileDraft.displayName || user} frame={option.id} className="profile-choice-avatar"/>
                  <strong>{option.label}</strong><span>{option.note}</span>
                </button>)}
              </div>
            </section>
            <section className="profile-settings-section">
              <div className="profile-section-heading"><div><strong>Анимация шапки</strong><span>GIF / WebP проигрываются сами; эффект можно отключить</span></div><Camera size={18}/></div>
              <div className="profile-motion-grid">
                {BANNER_MOTION_OPTIONS.map(option=><button type="button" key={option.id} className={`profile-motion-choice ${profileDraft.bannerMotion===option.id?'selected':''}`} onClick={()=>setProfileDraft(prev=>({...prev,bannerMotion:option.id}))}>
                  <span className={`motion-sample motion-${option.id}`}></span><strong>{option.label}</strong><small>{option.note}</small>
                </button>)}
              </div>
              <label className="profile-color-row"><span>Цвет оформления</span><input type="color" value={profileDraft.profileAccent || '#b56bff'} onChange={e=>setProfileDraft(prev=>({...prev,profileAccent:e.target.value}))}/></label>
            </section>
          </>}
        </div>
        <footer><span>Изменения сохраняются в аккаунте и видны другим пользователям.</span><div className="button-row"><button className="secondary" onClick={()=>setProfileOpen(false)}>Отмена</button><button className="primary" disabled={profileSaving || !!profileBusy} onClick={saveProfile}>{profileSaving?'Сохраняем…':'Сохранить профиль'}</button></div></footer>
      </section>
    </div>}

    {settingsOpen && <div className="settings-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setSettingsOpen(false)}}><section className="settings-modal"><header><div><span className="eyebrow">ПЕРСОНАЛИЗАЦИЯ</span><h2>Настроить Lunex</h2><p>Меняй внешний вид под себя.</p></div><button className="icon-btn" onClick={()=>setSettingsOpen(false)}><X/></button></header>
      <nav className="settings-tabs" aria-label="Разделы настроек"><button className={settingsTab==='app'?'active':''} onClick={()=>setSettingsTab('app')}><Settings2 size={15}/> Приложение</button><button className={settingsTab==='account'?'active':''} onClick={()=>setSettingsTab('account')}><UserRound size={15}/> Аккаунт</button></nav>
      {settingsTab === 'app' ? <div className="settings-content">
        <section className="setting-group"><h3><Palette size={17}/> Цвет акцента</h3><div className="swatches">{['#b56bff','#ff73d1','#58c7ff','#6de3a5','#ffb86b','#ff6b7a','#ffffff'].map(c=><button key={c} className={`swatch ${theme.accent===c?'picked':''}`} style={{background:c}} onClick={()=>changeTheme('accent',c)}>{theme.accent===c&&<Check size={16} color="#100c19"/>}</button>)}</div><label className="control-row">Свой цвет <input type="color" value={theme.accent} onChange={e=>changeTheme('accent',e.target.value)}/></label></section>
        <section className="setting-group"><h3><ImageIcon size={17}/> Фон и обои</h3><p>Это фон по умолчанию. Для отдельного диалога выбери фон в шапке этого чата.</p><div className="button-row"><button className="secondary" onClick={()=>wallpaperRef.current?.click()}><ImageIcon size={16}/> Выбрать фото</button><button className="secondary" onClick={()=>changeTheme('wallpaper','')}><RotateCcw size={16}/> Убрать фон</button><input ref={wallpaperRef} hidden type="file" accept="image/*" onChange={chooseWallpaper}/></div><label className="slider-label">Прозрачность панелей <b>{theme.transparency}%</b></label><input type="range" min="25" max="100" value={theme.transparency} onChange={e=>changeTheme('transparency',Number(e.target.value))}/><label className="slider-label">Размытие <b>{theme.blur}px</b></label><input type="range" min="0" max="24" value={theme.blur} onChange={e=>changeTheme('blur',Number(e.target.value))}/></section>
        <section className="setting-group"><h3><SlidersHorizontal size={17}/> Сообщения и текст</h3><label className="slider-label">Размер текста <b>{theme.fontSize}px</b></label><input type="range" min="12" max="20" value={theme.fontSize} onChange={e=>changeTheme('fontSize',Number(e.target.value))}/><label className="slider-label">Скругление пузырей <b>{theme.bubbleRadius}px</b></label><input type="range" min="6" max="28" value={theme.bubbleRadius} onChange={e=>changeTheme('bubbleRadius',Number(e.target.value))}/><label className="control-row">Анимации интерфейса <input type="checkbox" checked={theme.animations} onChange={e=>changeTheme('animations',e.target.checked)}/></label></section>
        <section className="setting-group"><h3><Sparkles size={17}/> Темы</h3><div className="button-row"><button className="primary" onClick={exportTheme}><Download size={16}/> Экспорт темы</button><button className="secondary" onClick={()=>fileRef.current?.click()}><Upload size={16}/> Импорт темы</button><input ref={fileRef} hidden type="file" accept="application/json,.json" onChange={importTheme}/></div><button className="text-button" onClick={()=>{setTheme(DEFAULT_THEME);setNotice('Настройки темы сброшены.')}}><RotateCcw size={15}/> Сбросить настройки</button></section>
        <div className="security-note"><ShieldCheck size={18}/><span><strong>Безопасность:</strong> пароли хэшируются, но личные и общественные сообщения пока не имеют сквозного шифрования. Сервер может читать переписки. Не отправляй секретные данные. Прямой эксперимент находится отдельно в /direct.html.</span></div>
      </div> : <div className="settings-content account-settings">
        <section className="account-settings-card">
          <ProfileAvatar src={profile.avatarUrl} name={user} frame={profile.avatarFrame} className="account-settings-avatar"/>
          <div className="account-settings-info"><strong>{profile.displayName || user}</strong><span>@{profile.username || 'аккаунт Lunex'}</span><p>{profile.statusText || 'Статус не задан'}</p></div>
        </section>
        <section className="setting-group"><h3><UserRound size={17}/> Профиль</h3><p>Аватар, рамка, обложка, биография и цвет профиля.</p><button className="primary wide" onClick={openProfileEditor}>Открыть настройки профиля</button></section>
        <section className="setting-group"><h3><ShieldCheck size={17}/> Сеанс и аккаунт</h3><p>Управление текущей учётной записью Lunex.</p><button className="secondary wide" onClick={logout}>Выйти из аккаунта</button></section>
      </div>}
      <footer><span>{settingsTab === 'app' ? 'Параметры интерфейса сохраняются на этом устройстве.' : 'Изменения профиля сохраняются в аккаунте.'}</span><button className="primary" onClick={()=>setSettingsOpen(false)}>Готово</button></footer>
    </section></div>}

    <input ref={chatWallpaperRef} hidden type="file" accept="image/*" onChange={chooseChatWallpaper}/>
    {folderDialogOpen && <div className="settings-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setFolderDialogOpen(false)}}><form className="small-modal" onSubmit={e=>{e.preventDefault();createChatFolder()}}><button type="button" className="icon-btn close-modal" onClick={()=>setFolderDialogOpen(false)}><X/></button><h2>Новая папка чатов</h2><p>Например: Друзья, Работа, Игры или Семья. Назначай чаты в папку прямо в списке.</p><input autoFocus value={folderName} onChange={e=>setFolderName(e.target.value)} placeholder="Название папки" maxLength="24"/><button className="primary wide" disabled={!folderName.trim()}>Создать папку</button></form></div>}
    {inviteResult && <div className="settings-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setInviteResult(null)}}><section className="small-modal"><button type="button" className="icon-btn close-modal" onClick={()=>setInviteResult(null)}><X/></button><h2>Приглашение в сообщество</h2><p>Передай этот код человеку. Он сможет вступить, пока приглашение действительно.</p><div className="invite-code">{inviteResult.code}</div><button className="primary wide" onClick={()=>{setInviteCode(inviteResult.code);setInviteResult(null);setNotice('Код приглашения оставлен в форме присоединения.')}}>Готово</button></section></div>}
    {joinCommunityOpen && <div className="settings-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setJoinCommunityOpen(false)}}><form className="small-modal" onSubmit={e=>{e.preventDefault();joinCommunityByInvite()}}><button type="button" className="icon-btn close-modal" onClick={()=>setJoinCommunityOpen(false)}><X/></button><h2>Присоединиться</h2><p>Введи код приглашения в сообщество Lunex.</p><input autoFocus value={inviteCode} onChange={e=>setInviteCode(e.target.value)} placeholder="Код приглашения" maxLength="100"/><button className="primary wide" disabled={!inviteCode.trim()}>Вступить</button></form></div>}
    {roleEditorOpen && <div className="settings-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setRoleEditorOpen(false)}}><section className="small-modal members-modal"><button type="button" className="icon-btn close-modal" onClick={()=>setRoleEditorOpen(false)}><X/></button><h2>Права ролей</h2><p>Изменение прав применяется на сервере. Владелец не редактируется.</p>{(community?.roles || []).filter(role=>role.id!=='owner').map(role=><section className="role-editor" key={role.id}><h3>{role.name}</h3>{[{id:'view',label:'Просматривать каналы'},{id:'send',label:'Отправлять сообщения'},{id:'manage_channels',label:'Создавать и изменять каналы'},{id:'manage_members',label:'Управлять участниками'},{id:'manage_community',label:'Создавать приглашения и управлять сообществом'},{id:'manage_messages',label:'Модерировать сообщения'}].map(permission=><label className="permission-row" key={permission.id}><input type="checkbox" checked={(roleDrafts[role.id] || []).includes(permission.id)} onChange={e=>setRoleDrafts(prev=>({...prev,[role.id]:e.target.checked?[...(prev[role.id] || []),permission.id]:(prev[role.id] || []).filter(value=>value!==permission.id)}))}/>{permission.label}</label>)}<button className="primary wide" onClick={()=>saveRolePermissions(role.id)}>Сохранить права «{role.name}»</button></section>)}</section></div>}
    {membersOpen && <div className="settings-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setMembersOpen(false)}}><section className="small-modal members-modal"><button type="button" className="icon-btn close-modal" onClick={()=>setMembersOpen(false)}><X/></button><h2>Участники · {community?.name}</h2><p>Роли и удаление участников проверяются сервером.</p>{communityMembers.map(member=><div className="member-row" key={member.user.id}><div className="row-main"><strong>{member.user.displayName}</strong><span>@{member.user.username} · {member.roleId}</span></div>{member.roleId!=='owner' && community?.myRole==='owner' && <select aria-label={`Роль ${member.user.username}`} value={member.roleId} onChange={e=>updateMemberRole(member,e.target.value)}><option value="member">Участник</option><option value="admin">Администратор</option></select>}{member.roleId!=='owner' && <button className="secondary" onClick={()=>removeCommunityMember(member)}>Удалить</button>}</div>)}<button className="primary wide" onClick={()=>setMembersOpen(false)}>Готово</button></section></div>}
    {(newCommunity || newChannel || newDm || newCategory) && <div className="settings-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget){setNewCommunity(false);setNewChannel(false);setNewDm(false);setNewCategory(false)}}}><form className="small-modal" onSubmit={e=>{e.preventDefault();newDm?openDm(e):newCommunity?createCommunity():newCategory?createCategory():createChannel()}}><button type="button" className="icon-btn close-modal" onClick={()=>{setNewCommunity(false);setNewChannel(false);setNewDm(false);setNewCategory(false)}}><X/></button><h2>{newDm?'Новый личный чат':newCommunity?'Создать сообщество':newCategory?'Создать категорию':'Добавить канал'}</h2><p>{newDm?'Введи логин пользователя, который уже создал аккаунт.':newCommunity?'Отдельное пространство для друзей или интересов.':newCategory?'Категории помогают группировать текстовые и голосовые каналы.':'Канал появится в выбранном сообществе.'}</p>{newDm ? <><input autoFocus value={dmUsername} onChange={e=>setDmUsername(e.target.value)} placeholder="Логин пользователя" maxLength="25"/><button type="button" className="primary wide" disabled={!dmUsername.trim()} onClick={openDm}>Открыть чат</button></> : <><input autoFocus value={newName} onChange={e=>setNewName(e.target.value)} placeholder={newCommunity?'Название сообщества':newCategory?'Название категории':'Название канала'} maxLength="48"/>{newChannel && <><label className="modal-option">Категория <select value={channelCategory} onChange={e=>setChannelCategory(e.target.value)}><option value="">Без категории</option>{(community?.categories || []).map(category=><option key={category.id} value={category.id}>{category.name}</option>)}</select></label><label className="modal-option">Тип канала <select value={channelType} onChange={e=>setChannelType(e.target.value)}><option value="text">Текстовый</option><option value="voice">Голосовой (комната пока без аудиопередачи)</option></select></label><label className="modal-option"><input type="checkbox" checked={privateChannel} onChange={e=>setPrivateChannel(e.target.checked)}/> Приватный канал (владелец и администраторы)</label></>}<button className="primary wide" disabled={!newName.trim()}>Создать</button></>}</form></div>}
    {(callState !== 'idle' || incomingCall) && <div className="call-overlay"><section className="call-card"><header><div><span className="eyebrow">LUNEX CALL</span><h2>{incomingCall ? `Входящий ${incomingCall.mode === 'video' ? 'видеозвонок' : 'звонок'}` : callMode === 'video' ? 'Видеозвонок' : 'Голосовой звонок'}</h2><p>{incomingCall?.caller?.displayName || dm?.other?.displayName || 'Собеседник'} · {callState === 'calling' ? 'Вызов…' : callState === 'connecting' ? 'Подключаемся…' : callState === 'connected' ? 'Соединено' : 'Ожидание ответа'}</p></div></header><audio ref={remoteAudioRef} autoPlay />{(callMode === 'video' || incomingCall?.mode === 'video') && <div className="call-videos">{remoteStream && <video ref={remoteVideoRef} autoPlay playsInline className="remote-video"/>}{localStream && <video ref={localVideoRef} autoPlay playsInline muted className="local-video"/>}{!remoteStream && <div className="video-placeholder">Ожидание видео собеседника…</div>}</div>}<div className="call-actions">{incomingCall ? <><button className="primary" onClick={acceptCall}><PhoneIncoming size={18}/> Принять</button><button className="danger" onClick={()=>{socket.emit('call:reject',{callId:incomingCall.callId,conversationId:incomingCall.conversationId});setIncomingCall(null);setCallState('idle')}}><PhoneOff size={18}/> Отклонить</button></> : <>{callState==='connected' && <><button className={callMuted?'secondary active-toggle':'secondary'} onClick={()=>{const next=!callMuted;localStreamRef.current?.getAudioTracks().forEach(t=>t.enabled=!next);setCallMuted(next)}}><Mic size={18}/> {callMuted?'Включить микрофон':'Выключить микрофон'}</button>{callMode==='video' && <button className="secondary" onClick={()=>{const next=!cameraOff;localStreamRef.current?.getVideoTracks().forEach(t=>t.enabled=!next);setCameraOff(next)}}><Video size={18}/> {cameraOff?'Включить камеру':'Выключить камеру'}</button>}</>}<button className="danger" onClick={()=>closeCall(true)}><PhoneOff size={18}/> Завершить</button></>}</div><p className="call-note">Звонки используют WebRTC. Если сеть не позволяет прямое соединение, может потребоваться настроенный TURN-сервер.</p></section></div>}
    {notice && <div className="toast" role="status">{notice}<button onClick={()=>setNotice('')}><X size={15}/></button></div>}
  </div>;
}

createRoot(document.getElementById('root')).render(<App/>);