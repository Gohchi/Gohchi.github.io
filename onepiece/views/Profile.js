import MainHeader from 'components/MainHeader.js';
import QrShare from 'components/QrShare.js';
import ThemePicker from 'components/ThemePicker.js';
import template from 'templates/Profile.js';

import { authStore, profileStore } from 'store';
import { normalizeUsername, usernameError, DISPLAY_NAME_MAX, publicLink } from 'data/profile.js';

const CHECK_DELAY = 400;

// Username (public URL) + display name, and the theme.
export default {
  components: { MainHeader, QrShare, ThemePicker },
  data() {
    return {
      authStore,
      profileStore,
      displayNameMax: DISPLAY_NAME_MAX,
      form: { username: '', displayName: '' },
      availability: '', // '' | 'checking' | 'free' | 'taken' | 'error'
      saving: false,
      message: '',
      error: '',
      savingChat: false,
      chatMessage: '',
      chatOk: false,
    };
  },
  computed: {
    username() {
      return normalizeUsername(this.form.username);
    },
    formatError() {
      return this.form.username ? usernameError(this.username) : '';
    },
    current() {
      return this.profileStore.profile;
    },
    unchanged() {
      return !!this.current
        && this.current.username === this.username
        && this.current.displayName === this.form.displayName.trim();
    },
    canSave() {
      return !this.saving && !this.unchanged && !usernameError(this.username)
        && (this.availability === 'free' || this.username === this.current?.username);
    },
  },
  watch: {
    // fill the form once the profile is known (it loads after sign-in)
    current: {
      immediate: true,
      handler(profile) {
        this.form = {
          username: profile?.username || '',
          displayName: profile?.displayName || this.authStore.user?.displayName || '',
        };
      },
    },
    username(name) {
      this.message = '';
      clearTimeout(this.checkTimer);
      if (!name || usernameError(name) || name === this.current?.username) {
        this.availability = '';
        return;
      }
      this.availability = 'checking';
      this.checkTimer = setTimeout(() => this.check(name), CHECK_DELAY);
    },
  },
  methods: {
    async check(name) {
      try {
        const free = await this.profileStore.isAvailable(name);
        if (name === this.username) this.availability = free ? 'free' : 'taken';
      } catch {
        if (name === this.username) this.availability = 'error';
      }
    },
    async save() {
      if (!this.canSave) return;
      this.saving = true;
      this.error = '';
      this.message = '';
      try {
        await this.profileStore.save({ username: this.username, displayName: this.form.displayName.trim() });
        this.availability = '';
        this.message = 'Profile saved.';
      } catch (error) {
        console.warn('[profile] save failed', error);
        this.error = error?.code === 'permission-denied'
          ? 'That username was just taken, or the Firestore rules are missing. Try another one.'
          : 'Could not save right now. Are you offline?';
      } finally {
        this.saving = false;
      }
    },
    async saveChatFrom(value) {
      this.savingChat = true;
      this.chatMessage = '';
      try {
        await this.profileStore.saveChatFrom(value);
        this.chatOk = true;
        this.chatMessage = value === 'friends' ? 'Only your friends can message you now.' : 'Anyone can message you now.';
      } catch (error) {
        console.warn('[profile] could not save the message setting', error);
        this.chatOk = false;
        this.chatMessage = 'Could not save right now. Are you offline?';
      } finally {
        this.savingChat = false;
      }
    },
    link(kind) {
      return publicLink(kind, this.current.username);
    },
  },
  template,
};
