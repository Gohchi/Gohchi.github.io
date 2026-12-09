import { collectionStore, displayStore } from 'store';
import { sortedGroups, NO_GROUP, NO_GROUP_NAME } from 'data/collection.js';

// Owner: the group the −/+ buttons add copies to and remove them from (card dialog, All cards).
// Shared by every page and kept on this device (displayStore.editGroup).
export default {
  data() {
    return { collectionStore, displayStore, noGroup: NO_GROUP, noGroupName: NO_GROUP_NAME };
  },
  computed: {
    groups() {
      return sortedGroups(this.collectionStore.data);
    },
  },
  template: /*html*/`
    <label class="edit-group small">
      <span>−/+ in</span>
      <select :value="displayStore.targetGroup" aria-label="Group the −/+ buttons add to and remove from" @change="displayStore.setEditGroup($event.target.value)">
        <option value="">Automatic (No group first)</option>
        <option :value="noGroup">{{ noGroupName }}</option>
        <option v-for="group in groups" :key="group.id" :value="group.id">{{ group.name }}</option>
      </select>
    </label>
  `,
};
