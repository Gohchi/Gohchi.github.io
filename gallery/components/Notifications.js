import { toastStore } from 'store';

// The toast at the bottom of the screen (toastStore.show(title, message, error)).
export default {
  data: () => ({ toastStore }),
  computed: {
    toast() {
      return this.toastStore.current;
    },
  },
  template: /*html*/`
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="translate-y-4 opacity-0"
      leave-active-class="transition duration-150 ease-in"
      leave-to-class="translate-y-4 opacity-0"
    >
      <div v-if="toast" role="status" aria-live="polite"
        class="fixed bottom-20 md:bottom-5 right-4 left-4 md:left-auto z-50 md:max-w-sm rounded-2xl shadow-2xl border bg-zinc-900 flex overflow-hidden"
        :class="toast.error ? 'border-red-500/50' : 'border-emerald-500/40'"
      >
        <div class="p-4 w-full flex items-start gap-3">
          <span class="text-lg leading-none" aria-hidden="true">{{ toast.error ? '⚠️' : '✅' }}</span>
          <div class="flex-1 min-w-0">
            <p class="text-sm font-semibold text-white">{{ toast.title }}</p>
            <p class="mt-1 text-sm text-zinc-400 break-words">{{ toast.message }}</p>
          </div>
          <button type="button" class="text-zinc-500 hover:text-white cursor-pointer" @click="toastStore.close()">
            <span class="sr-only">Close</span>&times;
          </button>
        </div>
      </div>
    </Transition>
  `,
};
