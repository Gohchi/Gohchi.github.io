import { toastStore } from 'store';

export default {
  data: () => ({ toastStore }),
  template: /*html*/`
    <div class="toast-area" role="status">
      <Transition name="toast">
        <div v-if="toastStore.text" class="toast">
          <PixelIcon v-if="toastStore.icon" :name="toastStore.icon" :size="24" />
          <strong>{{ toastStore.text }}</strong>
          <button v-if="toastStore.undo" type="button" class="link-button" @click="toastStore.runUndo()">Deshacer</button>
        </div>
      </Transition>
    </div>
  `,
};
