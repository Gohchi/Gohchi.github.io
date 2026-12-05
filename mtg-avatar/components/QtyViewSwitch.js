import { displayStore } from 'store';

// "×# | Stack": how copies show on card tiles (badge with the number, or a diagonal pile).
// The choice is shared by every grid and saved in this browser (displayStore).
export default {
  data() {
    return { displayStore };
  },
  template: /*html*/`
    <div class="segmented qty-view" role="group" aria-label="How to show copies">
      <button type="button" :class="{ on: displayStore.qtyView === 'badge' }" :aria-pressed="displayStore.qtyView === 'badge'" title="Show the number of copies" @click="displayStore.setQtyView('badge')">×#</button>
      <button type="button" :class="{ on: displayStore.qtyView === 'stack' }" :aria-pressed="displayStore.qtyView === 'stack'" title="Pile the copies" @click="displayStore.setQtyView('stack')">
        <span class="stack-icon" aria-hidden="true"></span>Stack
      </button>
    </div>
  `,
};
