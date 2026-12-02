import MainHeader from 'components/MainHeader.js';
import CardTile from 'components/CardTile.js';
import StatTable from 'components/StatTable.js';
import template from 'templates/Admin.js';

import { authStore } from 'store';
import { loadAdminStats } from 'data/adminStats.js';
import { getDbStatus, clearDbCache } from 'data/optcg-api.js';
import { SYNC_WORKFLOW_URL, FIREBASE_USERS_URL } from 'data/admin.js';
import { formatPrice } from 'data/cards.js';
import { statusLabel, STATUSES } from 'data/orders.js';

const POLL_EVERY = 20 * 1000;
const POLL_FOR = 15 * 60 * 1000;

const TABS = [
  { key: 'usage', label: 'Users & usage' },
  { key: 'data', label: 'Card data' },
];

const USER_COLUMNS = [
  { key: 'name', label: 'User', value: row => (row.username || row.displayName || '~' + row.uid).toLowerCase() },
  { key: 'collection', label: 'Collection', numeric: true, value: row => row.collection.copies },
  { key: 'sale', label: 'For sale', numeric: true, value: row => row.sale.copies },
  { key: 'wanted', label: 'Wanted', numeric: true, value: row => row.wanted.cards },
  { key: 'cart', label: 'Cart', numeric: true, value: row => row.cart.copies },
  { key: 'bought', label: 'Bought', numeric: true },
  { key: 'sold', label: 'Sold', numeric: true },
  { key: 'lastActive', label: 'Last active', numeric: true },
];

const SOURCE_COLUMNS = [
  { key: 'id', label: 'Set' },
  { key: 'name', label: 'Name' },
  { key: 'kind', label: 'Kind' },
  { key: 'count', label: 'Cards', numeric: true },
];

// #/admin — only for the site owner (data/admin.js). Everyone else gets the 404 view.
//  - Users & usage: who uses the app and how (Firestore, needs the admin rules)
//  - Card data: our copy of optcgapi in data/db/, and the GitHub Action that refreshes it
export default {
  components: { MainHeader, CardTile, StatTable },
  data() {
    return {
      authStore,
      tabs: TABS,
      tab: this.$route.query.tab === 'data' ? 'data' : 'usage',
      userColumns: USER_COLUMNS,
      sourceColumns: SOURCE_COLUMNS,
      workflowUrl: SYNC_WORKFLOW_URL,
      firebaseUsersUrl: FIREBASE_USERS_URL,
      statuses: STATUSES,
      // usage
      stats: null,
      statsStatus: 'idle', // 'idle' | 'loading' | 'ready' | 'error'
      statsError: '',
      userSearch: '',
      // card data
      db: null,
      dbStatus: 'idle', // 'idle' | 'loading' | 'ready' | 'error'
      dbError: '',
      waiting: null, // { since: checkedAt before the run, startedAt }
      result: '', // 'updated' | 'checked' | 'timeout'
    };
  },
  computed: {
    allowed() {
      return this.authStore.isAdmin;
    },
    users() {
      const list = this.stats?.users || [];
      const query = this.userSearch.trim().toLowerCase();
      if (!query) return list;
      return list.filter(row => [row.username, row.displayName, row.uid].some(text => String(text).toLowerCase().includes(query)));
    },
    orderStatuses() {
      const byStatus = this.stats?.totals.orders.byStatus || {};
      return Object.keys(this.statuses).map(key => ({ key, label: statusLabel(key), ...(byStatus[key] || { count: 0, total: 0, copies: 0 }) }));
    },
    tops() {
      if (!this.stats) return [];
      return [
        { key: 'wanted', title: 'Most wanted', one: 'collector', unit: 'collectors', cards: this.stats.top.wanted },
        { key: 'listed', title: 'Most listed for sale', one: 'seller', unit: 'sellers', cards: this.stats.top.listed },
        { key: 'ordered', title: 'Most ordered', one: 'copy', unit: 'copies', cards: this.stats.top.ordered },
      ];
    },
    sources() {
      return (this.db?.sources || []).map(source => ({ ...source, kind: source.kind === 'deck' ? 'Starter deck' : 'Booster set' }));
    },
    newestSources() {
      return this.db?.changes?.newSources || [];
    },
  },
  watch: {
    allowed: {
      immediate: true,
      handler(allowed) {
        if (allowed) this.loadTab(this.tab);
      },
    },
    tab(tab) {
      this.$router.replace({ query: tab === 'usage' ? {} : { tab } });
      if (this.allowed) this.loadTab(tab);
    },
  },
  unmounted() {
    this.stopWaiting();
  },
  methods: {
    formatPrice,
    statusLabel,
    loadTab(tab) {
      if (tab === 'usage' && this.statsStatus === 'idle') this.loadStats();
      if (tab === 'data' && this.dbStatus === 'idle') this.checkDb();
    },
    async loadStats() {
      this.statsStatus = 'loading';
      this.statsError = '';
      try {
        this.stats = await loadAdminStats();
        this.statsStatus = 'ready';
      } catch (error) {
        console.warn('[admin] stats', error);
        this.statsError = error?.code === 'permission-denied'
          ? 'Firestore refused the read: publish the rules from onepiece/firestore.rules.'
          : 'Could not load the stats. Are you offline?';
        this.statsStatus = 'error';
      }
    },
    async checkDb() {
      this.dbStatus = 'loading';
      this.dbError = '';
      try {
        this.db = await getDbStatus();
        this.dbStatus = 'ready';
      } catch (error) {
        console.warn('[admin] card data status', error);
        this.dbError = 'Could not read data/db/sources.json.';
        this.dbStatus = 'error';
      }
      return this.db;
    },
    // open GitHub and wait for the new sources.json to be published by Pages
    runSync() {
      window.open(this.workflowUrl, '_blank', 'noopener');
      this.result = '';
      this.stopWaiting();
      this.waiting = { since: this.db?.checkedAt || null, startedAt: Date.now() };
      this.timer = setInterval(() => this.poll(), POLL_EVERY);
    },
    async poll() {
      if (!this.waiting) return;
      const before = this.waiting.since;
      const previousUpdate = this.db?.updatedAt || null;
      const db = await this.checkDb().catch(() => null);
      if (db && db.checkedAt && db.checkedAt !== before) {
        this.result = db.updatedAt !== previousUpdate || !before ? 'updated' : 'checked';
        this.stopWaiting();
        await clearDbCache(); // Manage / card dialogs use the new data right away
      } else if (Date.now() - this.waiting.startedAt > POLL_FOR) {
        this.result = 'timeout';
        this.stopWaiting();
      }
    },
    stopWaiting() {
      clearInterval(this.timer);
      this.timer = null;
      this.waiting = null;
    },
    // "3 hours ago (2 Dec 2026, 14:05)"
    when(value) {
      if (!value) return 'never';
      const date = value instanceof Date ? value : new Date(value);
      if (Number.isNaN(date.getTime())) return 'never';
      return `${this.ago(date)} (${date.toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' })})`;
    },
    ago(value) {
      if (!value) return '—';
      const date = value instanceof Date ? value : new Date(value);
      const seconds = Math.round((Date.now() - date.getTime()) / 1000);
      const format = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
      const steps = [[60, 'second'], [60, 'minute'], [24, 'hour'], [30, 'day'], [12, 'month'], [Infinity, 'year']];
      let amount = seconds;
      for (const [size, unit] of steps) {
        if (Math.abs(amount) < size) return format.format(-amount, unit);
        amount = Math.round(amount / size);
      }
      return '';
    },
    userName(row) {
      return row.displayName || (row.username ? '@' + row.username : 'No profile yet');
    },
  },
  template,
};
