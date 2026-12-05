// Friends, blocks and chats of the signed-in user (data model: data/firebase.js, rules: firestore.rules).
//
// Live Firestore listeners while signed in (store.js calls bind(uid) on sign-in / sign-out):
//   - my friendships and requests, people I blocked, people who blocked me, my chats
//   - the messages of the chat on screen only (the last 30, more on demand)
// Blocking hides people inside the app: their pages, Market listings and chat (see hides()).
// New messages and friend requests become notifications (data/notify.js) while the app is open.

import { reactive } from 'vue';
import {
  getProfile,
  watchFriendships,
  requestFriend,
  acceptFriend,
  removeFriendship,
  watchBlocks,
  blockUser,
  unblockUser,
  watchChats,
  watchMessages,
  sendChatMessage,
  markChatRead,
  pairId,
  CHAT_LIMITS,
} from './firebase.js';
import { sanitizeProfile, nameOf } from './profile.js';
import { notifyStore } from './notify.js';

export { CHAT_LIMITS };

const watcher = {
  token: null, // the current subscription (late callbacks of older ones are ignored)
  stops: [],
  known: { friendships: null, chats: null }, // first snapshots seen (null = not yet: no notices)
};
const thread = { token: null, stop: null };
const reading = new Set(); // chat ids with a markRead on the way
const profileRequests = new Map(); // uid -> Promise

function stopAll() {
  watcher.stops.forEach(stop => stop());
  watcher.stops = [];
  watcher.token = null;
  watcher.known = { friendships: null, chats: null };
}

const errorText = error => (error?.code === 'permission-denied'
  ? 'Firestore refused it (check the rules).'
  : 'Could not reach the server. Are you offline?');

export const socialStore = reactive({
  uid: null,
  status: 'idle', // 'idle' | 'loading' | 'ready' | 'error'
  error: '',
  friendships: [], // [{ id, members, requestedBy, status }]
  blocking: [], // people I blocked: [{ by, uid }]
  blockedBy: [], // people who blocked me: [{ by, uid }]
  chats: [], // [{ id, members, count, lastAt, readAt, lastMessageAt, lastFrom, lastText }]
  people: {}, // uid -> public profile, null (no profile) or undefined (loading)

  // the chat on screen
  openWith: '', // the other person's uid
  messages: [],
  messagesStatus: 'idle', // 'idle' | 'loading' | 'ready' | 'error'
  limit: CHAT_LIMITS.PAGE,
  mayHaveOlder: false,
  sending: false,

  // ---- who is who ----
  other(members) {
    return members.find(uid => uid !== this.uid) || '';
  },
  friendshipWith(uid) {
    return this.friendships.find(item => item.members.includes(uid)) || null;
  },
  get friends() {
    return this.friendships.filter(item => item.status === 'accepted').map(item => this.other(item.members));
  },
  get incoming() {
    return this.friendships.filter(item => item.status === 'pending' && item.requestedBy !== this.uid)
      .map(item => this.other(item.members));
  },
  get outgoing() {
    return this.friendships.filter(item => item.status === 'pending' && item.requestedBy === this.uid)
      .map(item => this.other(item.members));
  },
  isBlocking(uid) {
    return this.blocking.some(block => block.uid === uid);
  },
  isBlockedBy(uid) {
    return this.blockedBy.some(block => block.by === uid);
  },
  // hidden in the app: I blocked them or they blocked me
  hides(uid) {
    return !!uid && uid !== this.uid && (this.isBlocking(uid) || this.isBlockedBy(uid));
  },
  // 'self' | 'blocking' | 'blocked-by' | 'friend' | 'pending-out' | 'pending-in' | 'none'
  relation(uid) {
    if (!uid || uid === this.uid) return 'self';
    if (this.isBlocking(uid)) return 'blocking';
    if (this.isBlockedBy(uid)) return 'blocked-by';
    const friendship = this.friendshipWith(uid);
    if (!friendship) return 'none';
    if (friendship.status === 'accepted') return 'friend';
    return friendship.requestedBy === this.uid ? 'pending-out' : 'pending-in';
  },
  // '' when I can write to them, otherwise why not (the rules check the same)
  messageBlock(uid) {
    if (!this.uid) return 'Sign in to send messages.';
    const relation = this.relation(uid);
    if (relation === 'self') return 'That’s you.';
    if (relation === 'blocking') return 'You blocked this person.';
    if (relation === 'blocked-by') return 'You can’t message this person.';
    const profile = this.people[uid];
    if (profile?.chatFrom === 'friends' && relation !== 'friend') return 'Only their friends can message them.';
    return '';
  },

  // ---- chats ----
  chatWith(uid) {
    return this.chats.find(chat => chat.id === pairId(this.uid, uid)) || null;
  },
  unread(chat) {
    if (!chat || !this.uid || chat.lastFrom === this.uid || !chat.lastMessageAt) return false;
    const read = chat.readAt[this.uid];
    return !read || chat.lastMessageAt > read;
  },
  // the chat list: not with people who blocked me
  get visibleChats() {
    return this.chats.filter(chat => !this.isBlockedBy(this.other(chat.members)));
  },
  get unreadCount() {
    return this.visibleChats.filter(chat => this.unread(chat) && !this.isBlocking(this.other(chat.members))).length;
  },
  get requestCount() {
    return this.incoming.filter(uid => !this.hides(uid)).length;
  },

  // ---- profiles of the people around me (cached; the chat rules use chatFrom) ----
  person(uid) {
    if (uid && !(uid in this.people) && !profileRequests.has(uid)) this.loadPerson(uid);
    return this.people[uid];
  },
  async loadPerson(uid, { force = false } = {}) {
    if (!uid) return null;
    if (!force && profileRequests.has(uid)) return profileRequests.get(uid);
    const request = (async () => {
      try {
        const profile = sanitizeProfile(await getProfile(uid));
        this.people = { ...this.people, [uid]: profile };
        return profile;
      } catch (error) {
        console.warn('[social] could not load a profile', error);
        profileRequests.delete(uid);
        return null;
      }
    })();
    profileRequests.set(uid, request);
    return request;
  },
  // a profile I already have (public pages): no extra read
  rememberPerson(uid, profile) {
    if (uid && profile) {
      this.people = { ...this.people, [uid]: profile };
      profileRequests.set(uid, Promise.resolve(profile));
    }
  },
  nameOf(uid) {
    const profile = this.person(uid);
    return profile ? nameOf(profile) : profile === null ? 'Someone' : '…';
  },

  // ---- listeners ----
  bind(uid) {
    stopAll();
    this.closeChat();
    this.uid = uid || null;
    this.friendships = [];
    this.blocking = [];
    this.blockedBy = [];
    this.chats = [];
    this.error = '';
    if (!uid) {
      this.status = 'idle';
      return;
    }
    this.status = 'loading';
    const token = {};
    watcher.token = token;
    const live = fn => (...args) => {
      if (watcher.token === token) fn(...args);
    };
    const onError = live(error => {
      console.warn('[social] listener failed', error);
      this.error = errorText(error);
      this.status = 'error';
    });
    const ready = new Set();
    const done = name => {
      ready.add(name);
      if (ready.size === 4) this.status = 'ready';
    };
    const subscribe = promise => promise
      .then(stop => (watcher.token === token ? watcher.stops.push(stop) : stop()))
      .catch(onError);

    subscribe(watchFriendships(uid, live(list => {
      this.noticeRequests(list);
      this.friendships = list;
      list.forEach(item => this.person(this.other(item.members)));
      done('friendships');
    }), onError));
    subscribe(watchBlocks('by', uid, live(list => {
      this.blocking = list;
      list.forEach(block => this.person(block.uid));
      done('blocking');
    }), onError));
    subscribe(watchBlocks('uid', uid, live(list => {
      this.blockedBy = list;
      done('blockedBy');
    }), onError));
    subscribe(watchChats(uid, live(list => {
      this.noticeMessages(list);
      this.chats = list;
      list.forEach(chat => this.person(this.other(chat.members)));
      if (this.openWith) this.followOpenChat();
      done('chats');
    }), onError));
  },

  // new incoming requests after the first snapshot
  noticeRequests(list) {
    const known = watcher.known.friendships;
    watcher.known.friendships = new Map(list.map(item => [item.id, item.status]));
    if (!known) return;
    for (const item of list) {
      const other = this.other(item.members);
      if (this.hides(other)) continue;
      const before = known.get(item.id);
      if (!before && item.status === 'pending' && item.requestedBy !== this.uid) {
        this.loadPerson(other).then(profile => notifyStore.push({
          title: `${nameOf(profile) || 'Someone'} wants to be your friend`,
          to: '/friends',
          tag: 'friend-' + item.id,
        }));
      } else if (before === 'pending' && item.status === 'accepted' && item.requestedBy === this.uid) {
        this.loadPerson(other).then(profile => notifyStore.push({
          title: `${nameOf(profile) || 'Someone'} accepted your friend request`,
          to: '/friends',
          tag: 'friend-' + item.id,
        }));
      }
    }
  },

  // a newer message from the other person, outside the chat on screen
  noticeMessages(list) {
    const known = watcher.known.chats;
    watcher.known.chats = new Map(list.map(chat => [chat.id, chat.lastMessageAt?.getTime() || 0]));
    if (!known) return;
    for (const chat of list) {
      const other = this.other(chat.members);
      const at = chat.lastMessageAt?.getTime() || 0;
      if (at <= (known.get(chat.id) || 0) || chat.lastFrom !== other || this.hides(other)) continue;
      if (this.openWith === other && !document.hidden) continue;
      this.loadPerson(other).then(profile => notifyStore.push({
        title: `Message from ${nameOf(profile) || 'someone'}`,
        body: chat.lastText,
        to: profile ? '/chats/' + profile.username : '/chats',
        tag: 'chat-' + chat.id,
      }));
    }
  },

  // ---- the chat on screen ----
  openChat(uid) {
    if (this.openWith === uid) return;
    this.closeChat();
    this.openWith = uid;
    this.person(uid);
    this.followOpenChat();
  },
  closeChat() {
    thread.stop?.();
    thread.stop = null;
    thread.token = null;
    this.openWith = '';
    this.messages = [];
    this.messagesStatus = 'idle';
    this.limit = CHAT_LIMITS.PAGE;
    this.mayHaveOlder = false;
  },
  // listen to the messages once the chat exists (the rules need the chat doc), mark it read
  followOpenChat() {
    const chat = this.chatWith(this.openWith);
    if (!chat) {
      if (!thread.token) this.messagesStatus = 'ready'; // nothing yet: the first message creates it
      return;
    }
    if (!thread.token) this.listenMessages(chat.id);
    if (this.unread(chat) && !document.hidden) this.markRead(chat);
  },
  listenMessages(chatId) {
    thread.stop?.();
    const token = {};
    thread.token = token;
    if (!this.messages.length) this.messagesStatus = 'loading';
    const limit = this.limit;
    watchMessages(chatId, limit, (messages, size) => {
      if (thread.token !== token) return;
      this.messages = messages;
      this.mayHaveOlder = size >= limit;
      this.messagesStatus = 'ready';
    }, error => {
      if (thread.token !== token) return;
      console.warn('[social] could not load the messages', error);
      this.messagesStatus = 'error';
    })
      .then(stop => (thread.token === token ? (thread.stop = stop) : stop()))
      .catch(() => {
        if (thread.token === token) this.messagesStatus = 'error';
      });
  },
  loadOlder() {
    const chat = this.chatWith(this.openWith);
    if (!chat || !this.mayHaveOlder) return;
    this.limit += CHAT_LIMITS.PAGE;
    this.listenMessages(chat.id);
  },
  async markRead(chat) {
    if (reading.has(chat.id)) return;
    reading.add(chat.id);
    try {
      await markChatRead(this.uid, chat.id);
    } catch (error) {
      console.warn('[social] could not mark the chat as read', error);
    } finally {
      reading.delete(chat.id);
    }
  },
  // the time left before I can send again (ms)
  cooldownLeft(uid, now = Date.now()) {
    const last = this.chatWith(uid)?.lastAt[this.uid];
    return last ? Math.max(0, last.getTime() + CHAT_LIMITS.COOLDOWN_MS - now) : 0;
  },
  // true when sent
  async send(uid, text) {
    const clean = String(text || '').trim().slice(0, CHAT_LIMITS.TEXT);
    if (!clean || this.sending) return false;
    const reason = this.messageBlock(uid);
    if (reason) {
      this.error = reason;
      return false;
    }
    const wait = this.cooldownLeft(uid);
    if (wait) await new Promise(resolve => setTimeout(resolve, wait + 100));
    this.sending = true;
    this.error = '';
    try {
      await sendChatMessage(this.uid, uid, clean);
      return true;
    } catch (error) {
      console.warn('[social] could not send', error);
      this.error = error?.code === 'permission-denied'
        ? 'Message not sent: this person doesn’t accept messages from you right now.'
        : 'Message not sent. Are you offline?';
      return false;
    } finally {
      this.sending = false;
    }
  },

  // ---- friends and blocks (the listeners update the lists) ----
  async run(action) {
    this.error = '';
    try {
      await action();
      return true;
    } catch (error) {
      console.warn('[social] action failed', error);
      this.error = errorText(error);
      return false;
    }
  },
  addFriend(uid) {
    return this.run(() => requestFriend(this.uid, uid));
  },
  acceptFriend(uid) {
    return this.run(() => acceptFriend(this.uid, uid));
  },
  removeFriend(uid) {
    return this.run(() => removeFriendship(this.uid, uid));
  },
  block(uid) {
    return this.run(() => blockUser(this.uid, uid, {
      hasFriendship: !!this.friendshipWith(uid),
      hasChat: !!this.chatWith(uid)?.lastText,
    }));
  },
  unblock(uid) {
    return this.run(() => unblockUser(this.uid, uid));
  },
});

// back to the tab: mark the chat on screen as read
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && socialStore.openWith) socialStore.followOpenChat();
});
