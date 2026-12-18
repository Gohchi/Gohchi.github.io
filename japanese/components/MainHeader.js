import { toRefs, defineEmits } from 'vue';

import {
  voiceStore,
  zoomStore,
  furiganaStore,
  profileStore,
  authStatusLabel,
} from 'store';

import {
  showDialog,
  closeDialog,
} from 'tools';

import { DAKUTEN_MAP, HANDAKUTEN_MAP } from 'data/kana-romaji.js';
import NavMenu from 'components/NavMenu.js';
import LevelNotifier from 'components/LevelNotifier.js';
import { notificationStore, timeAgo } from 'data/notifications.js';
import { claimPopover, releasePopover } from 'data/popovers.js';

// the "not signed in" dot on the avatar is shown until the panel is opened once on this device
const HINT_KEY = 'jp-signin-hint-seen';
const signInHintSeen = () => {
  try {
    return localStorage.getItem(HINT_KEY) === 'true';
  } catch {
    return true;
  }
};
const markSignInHintSeen = () => {
  try {
    localStorage.setItem(HINT_KEY, 'true');
  } catch {
    // ignore privacy-mode errors
  }
  return true;
};


export default {
  components: { NavMenu, LevelNotifier },
  props: {
    title: String,
    subtitle: String,
    isHome: Boolean,
    hideFurigana: Boolean,
    hideZoom: Boolean,
  },
  setup(props, { emit }) {
    const {
      title,
      subtitle,
      isHome,
      hideFurigana,
      hideZoom,
    } = toRefs(props);

    return {
      title,
      subtitle,
      isHome,
      onChangeFurigana: () => {
        furiganaStore.switchFurigana();
        emit('onChangeFurigana')
      },
      onOpenZoom: () => zoomStore.openZoom(),
      hideFurigana,
      hideZoom,
    };
  },
  data() {
    return {
      "showMenu": false,
      "voices": [],
      "wordBuilder": '', // word being assembled by clicking kana in the dialog
      zoomStore,
      voiceStore,
      profileStore,
      notificationStore,
      showPanel: false, // the account + notifications panel under the avatar
      newIds: [], // ids that were unread when the list was opened (shown highlighted)
      hintSeen: signInHintSeen(),
    };
  },
  computed: {
    authStatusText() {
      return authStatusLabel(profileStore.authStatus);
    },
    // a small dot on the avatar until a signed-out person opens the panel once
    showSignInHint() {
      return !this.hintSeen && !profileStore.user && !profileStore.authStatus;
    },
    avatarLabel() {
      if (profileStore.user) return notificationStore.unread ? `Profile · ${notificationStore.unread} new notifications` : 'Profile';
      return notificationStore.unread ? `Profile · not signed in · ${notificationStore.unread} new notifications` : 'Profile · not signed in';
    },
  },
  watch: {
    // opening one popover closes the others (filters, kanji dialog...)
    showMenu(isOpen) {
      if (isOpen) claimPopover('main-menu', () => { this.showMenu = false; });
      else releasePopover('main-menu');
    },
    showPanel(isOpen) {
      if (isOpen) {
        claimPopover('notifications', () => this.closePanel());
        document.addEventListener('keydown', this.onPanelKey);
      } else {
        releasePopover('notifications');
        document.removeEventListener('keydown', this.onPanelKey);
      }
    },
  },
  created() {
    this.onPanelKey = event => {
      if (event.key === 'Escape') this.closePanel({ focusAvatar: true });
    };
  },
  beforeUnmount() {
    releasePopover('main-menu');
    releasePopover('notifications');
    document.removeEventListener('keydown', this.onPanelKey);
  },
  methods: {
    timeAgo,
    togglePanel() {
      if (this.showPanel) return this.closePanel();
      this.showMenu = false;
      this.newIds = notificationStore.items.filter(item => !item.read).map(item => item.id);
      notificationStore.markAllRead();
      if (!this.hintSeen) this.hintSeen = markSignInHintSeen();
      this.showPanel = true;
    },
    closePanel({ focusAvatar = false } = {}) {
      this.showPanel = false;
      this.newIds = [];
      if (focusAvatar) this.$nextTick(() => this.$refs.avatarButton?.focus());
    },
    signIn() {
      profileStore.signIn();
    },
    showDialog,
    closeDialog,
    // "/" only matches exactly; the rest also match their sub-routes (/topics/time)
    isActive(to) {
      const path = this.$route?.path || '/';
      return to === '/' ? path === '/' : path === to || path.startsWith(to + '/');
    },
    selectVoice(voice) {
      voiceStore.selectVoice(voice);
      voiceStore.speak("これはテストです");
    },
    async loadVoices() {
      this.voices = await voiceStore.getVoices();
    },

    // --- word builder (kana dialog) ---
    appendToWordBuilder(char) {
      this.wordBuilder += char;
    },
    appendSpaceToWordBuilder() {
      this.wordBuilder += '　'; // ideographic (full-width) space
    },
    backspaceWordBuilder() {
      this.wordBuilder = [...this.wordBuilder].slice(0, -1).join('');
    },
    clearWordBuilder() {
      this.wordBuilder = '';
    },
    applyDakutenToWordBuilder() {
      const chars = [...this.wordBuilder];
      if (!chars.length) return;
      const lastIndex = chars.length - 1;
      const mapped = DAKUTEN_MAP[chars[lastIndex]];
      if (mapped) {
        chars[lastIndex] = mapped;
        this.wordBuilder = chars.join('');
      }
    },
    applyHandakutenToWordBuilder() {
      const chars = [...this.wordBuilder];
      if (!chars.length) return;
      const lastIndex = chars.length - 1;
      const mapped = HANDAKUTEN_MAP[chars[lastIndex]];
      if (mapped) {
        chars[lastIndex] = mapped;
        this.wordBuilder = chars.join('');
      }
    },
  },
  mounted() {
    this.loadVoices();
  },
  template: /*html*/`
    <div class="backdrop" v-if="showMenu" @click="showMenu=false"></div>
    <div class="backdrop" v-if="showPanel" @click="closePanel"></div>
    <header>
      <div class="title">
        <div>
          <div>{{ title }}</div>
          <div v-if="subtitle" class="subtitle-text">{{ subtitle }}</div>
        </div>
        <slot></slot>
      </div>
      
      <ul class="menu-index" v-if="showMenu">
        <NavMenu />

        <li class="menu-divider" aria-hidden="true"><hr></li>

        <li>
          <button type="button" class="chip assist-chip" @click="showDialog('dialog-kana'); showMenu=false;">
            Hiragana and Katakana
          </button>
        </li>
        <li v-if="!hideFurigana">
          <button type="button" class="chip assist-chip" @click="onChangeFurigana()">
            Switch furigana
          </button>
        </li>
        <li v-if="!hideZoom">
          <button type="button" class="chip assist-chip" @click="onOpenZoom()">
            Zoom level
          </button>
        </li>
        <li v-if="!!voices.length">
          <button type="button" class="chip assist-chip" @click="showDialog('dialog-voices'); showMenu=false;">
            Change voice
          </button>
        </li>
      </ul>
      
      <div class="profile-wrap">
        <button
          type="button"
          ref="avatarButton"
          class="icon-profile"
          :class="{ selected: isActive('/profile') || showPanel, loading: profileStore.authBusy }"
          :title="avatarLabel"
          :aria-label="avatarLabel"
          aria-haspopup="dialog"
          :aria-expanded="showPanel"
          aria-controls="account-panel"
          @click="togglePanel"
        >
          <img v-if="profileStore.user && profileStore.user.photoURL" :src="profileStore.user.photoURL" alt="" />
          <span v-else>{{ profileStore.profile.avatar || '👤' }}</span>
        </button>
        <span v-if="notificationStore.unread" class="notif-badge" aria-hidden="true">{{ notificationStore.unread > 9 ? '9+' : notificationStore.unread }}</span>
        <span v-else-if="showSignInHint" class="signin-hint-dot" aria-hidden="true"></span>

        <div v-if="showPanel" id="account-panel" class="notif-panel" role="dialog" aria-label="Account and notifications">
          <section class="notif-account">
            <p v-if="profileStore.authStatus" class="notif-account-status" role="status">{{ authStatusText }}</p>

            <div v-else-if="profileStore.user" class="notif-account-user">
              <img v-if="profileStore.user.photoURL" :src="profileStore.user.photoURL" alt="" />
              <span v-else class="notif-account-avatar" aria-hidden="true">{{ profileStore.profile.avatar || '👤' }}</span>
              <div>
                <strong>{{ profileStore.user.displayName || profileStore.profile.displayName || 'Signed in' }}</strong>
                <small>{{ profileStore.user.email }}</small>
                <small class="notif-account-synced">Synced across your devices ✓</small>
              </div>
            </div>

            <template v-else>
              <p class="notif-account-text">💾 Your progress is saved only in this browser. Sign in to keep it safe and use it on any device.</p>
              <button type="button" class="notif-signin" @click="signIn">
                <span class="notif-signin-g" aria-hidden="true">G</span> Sign in with Google
              </button>
              <p v-if="profileStore.authError" class="notif-account-error" role="alert">{{ profileStore.authError }}</p>
            </template>

            <router-link to="/profile" class="notif-profile" @click="closePanel">Go to profile →</router-link>
          </section>

          <div class="notif-head">
            <span>Notifications</span>
            <button type="button" class="filter-link" v-if="notificationStore.items.length" @click="notificationStore.clear()">Clear</button>
          </div>

          <ul class="notif-list" v-if="notificationStore.items.length">
            <li v-for="item in notificationStore.items" :key="item.id" :class="{ 'is-new': newIds.includes(item.id) }">
              <router-link v-if="item.to" :to="item.to" class="notif-item" @click="closePanel">
                <span aria-hidden="true">{{ item.icon }}</span>
                <span class="notif-text">{{ item.text }}</span>
                <small>{{ timeAgo(item.ts) }}</small>
              </router-link>
              <div v-else class="notif-item">
                <span aria-hidden="true">{{ item.icon }}</span>
                <span class="notif-text">{{ item.text }}</span>
                <small>{{ timeAgo(item.ts) }}</small>
              </div>
            </li>
          </ul>
          <p class="notif-empty" v-else>No notifications yet.</p>
        </div>
      </div>
      
      <button
        type="button"
        class="icon-menu"
        :aria-label="showMenu ? 'Close menu' : 'Open menu'"
        :aria-expanded="showMenu"
        title="Menu"
        @click="showMenu=!showMenu"
      ></button>
    </header>

    <LevelNotifier />

    
    <div v-if="zoomStore.showZoomMenu" class="zoom-menu">
      <div class="zoom-level">
        <input
          type="range"
          id="zoom-level"
          name="zoom-level"
          min="100"
          max="200"
          :value="zoomStore.zoomLevel ?? 100"
          step="1"
          @change="e => zoomStore.onZoomChange(e)"
        />
        <label for="zoom-level">Zoom</label>
      </div>
      <button @click="zoomStore.confirmZoomLevel()">&#10004;</button>
      <button @click="zoomStore.cancelZoomLevel()">&#10060;</button>
    </div>
    
    <dialog id="dialog-kana">
      <button class="close-btn" @click="closeDialog('dialog-kana')" aria-label="Close">&times;</button>

      <div class="word-builder">
        <input
          type="text"
          class="word-builder-input"
          v-model="wordBuilder"
          placeholder="Click kana below to build a word..."
          aria-label="Word being built"
        />
        <button class="word-builder-action" title="Backspace" @click="backspaceWordBuilder()">⌫</button>
        <button class="word-builder-action" title="Clear" @click="clearWordBuilder()">✕</button>
      </div>

      <div class="tables">
        <div>
          <span class="kana-title">Hiragana</span>
          <div class="content">
            <table class="hiragana-table kana-table">
              <tr>
                <td class="kana-action" title="Chōonpu — long vowel mark" @click="appendToWordBuilder('ー')">ー</td>
                <td class="kana-cell" @click="appendToWordBuilder('わ')">わ</td><td class="kana-cell" @click="appendToWordBuilder('ら')">ら</td><td class="kana-cell" @click="appendToWordBuilder('や')">や</td><td class="kana-cell" @click="appendToWordBuilder('ま')">ま</td><td class="kana-cell" @click="appendToWordBuilder('は')">は</td><td class="kana-cell" @click="appendToWordBuilder('な')">な</td><td class="kana-cell" @click="appendToWordBuilder('た')">た</td><td class="kana-cell" @click="appendToWordBuilder('さ')">さ</td><td class="kana-cell" @click="appendToWordBuilder('か')">か</td><td class="kana-cell" @click="appendToWordBuilder('あ')">あ</td>
              </tr>
              <tr>
                <td class="kana-action" title="Dakuten — modifies the last character" @click="applyDakutenToWordBuilder()">゛</td>
                <td class="kana-cell" @click="appendToWordBuilder('「')">「</td><td class="kana-cell" @click="appendToWordBuilder('り')">り</td><td class="kana-cell" @click="appendToWordBuilder('」')">」</td><td class="kana-cell" @click="appendToWordBuilder('み')">み</td><td class="kana-cell" @click="appendToWordBuilder('ひ')">ひ</td><td class="kana-cell" @click="appendToWordBuilder('に')">に</td><td class="kana-cell" @click="appendToWordBuilder('ち')">ち</td><td class="kana-cell" @click="appendToWordBuilder('し')">し</td><td class="kana-cell" @click="appendToWordBuilder('き')">き</td><td class="kana-cell" @click="appendToWordBuilder('い')">い</td>
              </tr>
              <tr>
                <td class="kana-action" title="Handakuten — modifies the last character" @click="applyHandakutenToWordBuilder()">゜</td>
                <td class="kana-cell" @click="appendToWordBuilder('を')">を</td><td class="kana-cell" @click="appendToWordBuilder('る')">る</td><td class="kana-cell" @click="appendToWordBuilder('ゆ')">ゆ</td><td class="kana-cell" @click="appendToWordBuilder('む')">む</td><td class="kana-cell" @click="appendToWordBuilder('ふ')">ふ</td><td class="kana-cell" @click="appendToWordBuilder('ぬ')">ぬ</td><td class="kana-cell" @click="appendToWordBuilder('つ')">つ</td><td class="kana-cell" @click="appendToWordBuilder('す')">す</td><td class="kana-cell" @click="appendToWordBuilder('く')">く</td><td class="kana-cell" @click="appendToWordBuilder('う')">う</td>
              </tr>
              <tr>
                <td class="kana-action" title="Space" @click="appendSpaceToWordBuilder()">␣</td>
                <td class="kana-cell" @click="appendToWordBuilder('。')">。</td><td class="kana-cell" @click="appendToWordBuilder('れ')">れ</td><td class="kana-cell" @click="appendToWordBuilder('、')">、</td><td class="kana-cell" @click="appendToWordBuilder('め')">め</td><td class="kana-cell" @click="appendToWordBuilder('へ')">へ</td><td class="kana-cell" @click="appendToWordBuilder('ね')">ね</td><td class="kana-cell" @click="appendToWordBuilder('て')">て</td><td class="kana-cell" @click="appendToWordBuilder('せ')">せ</td><td class="kana-cell" @click="appendToWordBuilder('け')">け</td><td class="kana-cell" @click="appendToWordBuilder('え')">え</td>
              </tr>
              <tr>
                <td class="kana-action" title="Backspace" @click="backspaceWordBuilder()">⌫</td>
                <td class="kana-cell" @click="appendToWordBuilder('ん')">ん</td><td class="kana-cell" @click="appendToWordBuilder('ろ')">ろ</td><td class="kana-cell" @click="appendToWordBuilder('よ')">よ</td><td class="kana-cell" @click="appendToWordBuilder('も')">も</td><td class="kana-cell" @click="appendToWordBuilder('ほ')">ほ</td><td class="kana-cell" @click="appendToWordBuilder('の')">の</td><td class="kana-cell" @click="appendToWordBuilder('と')">と</td><td class="kana-cell" @click="appendToWordBuilder('そ')">そ</td><td class="kana-cell" @click="appendToWordBuilder('こ')">こ</td><td class="kana-cell" @click="appendToWordBuilder('お')">お</td>
              </tr>
            </table>
          </div>
        </div>

        <div>
          <span class="kana-title">Katakana</span>
          <div class="content">
            <table class="katakana-table kana-table">
              <tr>
                <td class="kana-action" title="Dasshu — double-hyphen dash" @click="appendToWordBuilder('゠')">゠</td>
                <td class="kana-cell" @click="appendToWordBuilder('ワ')">ワ</td><td class="kana-cell" @click="appendToWordBuilder('ラ')">ラ</td><td class="kana-cell" @click="appendToWordBuilder('ヤ')">ヤ</td><td class="kana-cell" @click="appendToWordBuilder('マ')">マ</td><td class="kana-cell" @click="appendToWordBuilder('ハ')">ハ</td><td class="kana-cell" @click="appendToWordBuilder('ナ')">ナ</td><td class="kana-cell" @click="appendToWordBuilder('タ')">タ</td><td class="kana-cell" @click="appendToWordBuilder('サ')">サ</td><td class="kana-cell" @click="appendToWordBuilder('カ')">カ</td><td class="kana-cell" @click="appendToWordBuilder('ア')">ア</td>
              </tr>
              <tr>
                <td class="kana-action" title="Dakuten — modifies the last character" @click="applyDakutenToWordBuilder()">゛</td>
                <td class="kana-cell" @click="appendToWordBuilder('ー')">ー</td><td class="kana-cell" @click="appendToWordBuilder('リ')">リ</td><td class="kana-cell" @click="appendToWordBuilder('・')">・</td><td class="kana-cell" @click="appendToWordBuilder('ミ')">ミ</td><td class="kana-cell" @click="appendToWordBuilder('ヒ')">ヒ</td><td class="kana-cell" @click="appendToWordBuilder('ニ')">ニ</td><td class="kana-cell" @click="appendToWordBuilder('チ')">チ</td><td class="kana-cell" @click="appendToWordBuilder('シ')">シ</td><td class="kana-cell" @click="appendToWordBuilder('キ')">キ</td><td class="kana-cell" @click="appendToWordBuilder('イ')">イ</td>
              </tr>
              <tr>
                <td class="kana-action" title="Handakuten — modifies the last character" @click="applyHandakutenToWordBuilder()">゜</td>
                <td class="kana-cell" @click="appendToWordBuilder('ヲ')">ヲ</td><td class="kana-cell" @click="appendToWordBuilder('ル')">ル</td><td class="kana-cell" @click="appendToWordBuilder('ユ')">ユ</td><td class="kana-cell" @click="appendToWordBuilder('ム')">ム</td><td class="kana-cell" @click="appendToWordBuilder('フ')">フ</td><td class="kana-cell" @click="appendToWordBuilder('ヌ')">ヌ</td><td class="kana-cell" @click="appendToWordBuilder('ツ')">ツ</td><td class="kana-cell" @click="appendToWordBuilder('ス')">ス</td><td class="kana-cell" @click="appendToWordBuilder('ク')">ク</td><td class="kana-cell" @click="appendToWordBuilder('ウ')">ウ</td>
              </tr>
              <tr>
                <td class="kana-action" title="Space" @click="appendSpaceToWordBuilder()">␣</td>
                <td class="kana-cell" @click="appendToWordBuilder('『')">『</td><td class="kana-cell" @click="appendToWordBuilder('レ')">レ</td><td class="kana-cell" @click="appendToWordBuilder('』')">』</td><td class="kana-cell" @click="appendToWordBuilder('メ')">メ</td><td class="kana-cell" @click="appendToWordBuilder('ヘ')">ヘ</td><td class="kana-cell" @click="appendToWordBuilder('ネ')">ネ</td><td class="kana-cell" @click="appendToWordBuilder('テ')">テ</td><td class="kana-cell" @click="appendToWordBuilder('セ')">セ</td><td class="kana-cell" @click="appendToWordBuilder('ケ')">ケ</td><td class="kana-cell" @click="appendToWordBuilder('エ')">エ</td>
              </tr>
              <tr>
                <td class="kana-action" title="Backspace" @click="backspaceWordBuilder()">⌫</td>
                <td class="kana-cell" @click="appendToWordBuilder('ン')">ン</td><td class="kana-cell" @click="appendToWordBuilder('ロ')">ロ</td><td class="kana-cell" @click="appendToWordBuilder('ヨ')">ヨ</td><td class="kana-cell" @click="appendToWordBuilder('モ')">モ</td><td class="kana-cell" @click="appendToWordBuilder('ホ')">ホ</td><td class="kana-cell" @click="appendToWordBuilder('ノ')">ノ</td><td class="kana-cell" @click="appendToWordBuilder('ト')">ト</td><td class="kana-cell" @click="appendToWordBuilder('ソ')">ソ</td><td class="kana-cell" @click="appendToWordBuilder('コ')">コ</td><td class="kana-cell" @click="appendToWordBuilder('オ')">オ</td>
              </tr>
            </table>
          </div>
        </div>
      </div>

      <p class="kana-info">Hiragana and Katakana are two of the three main scripts used in Japanese writing. Hiragana is used for native Japanese words, while Katakana is typically used for foreign words and names. Click any kana to add it to the word above — the leftmost column and the former blank cells hold ー (chōonpu), ゠ (dasshu), ゛ (dakuten), ゜ (handakuten), ␣ (space), ⌫ (backspace), and 「」『』。、 (closing/ending punctuation).</p>
    </dialog>
    
    <dialog id="dialog-voices">
      <button class="close-btn" @click="closeDialog('dialog-voices')" aria-label="Close">&times;</button>
      <h2>Select Voice</h2>
      <p>Pick a voice to hear "これはテストです" (This is a test).</p>
      <div class="content">
        <ul class="voice-list">
          <li v-for="(voice, idx) in voices" :key="voice.voiceURI">
            <button
              type="button"
              :class="{ selected: voiceStore.selectedVoice && voiceStore.selectedVoice.voiceURI === voice.voiceURI }"
              :aria-pressed="Boolean(voiceStore.selectedVoice && voiceStore.selectedVoice.voiceURI === voice.voiceURI)"
              @click="selectVoice(voice)"
            >
              {{ voice.name }} <span v-if="voice.lang">({{ voice.lang }})</span>
            </button>
          </li>
        </ul>
      </div>
    </dialog>
  `,
}