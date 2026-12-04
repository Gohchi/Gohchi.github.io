import HeroScene from 'components/HeroScene.js';
import RelatedPanel from 'components/RelatedPanel.js';

import template from 'templates/Scene.js';

import { scenes, getScene, relatedTo } from 'data/scenes.js';

// One scene: #/scene/:id
export default {
  components: { HeroScene, RelatedPanel },
  props: {
    id: { type: String, required: true },
  },
  computed: {
    scene() {
      return getScene(this.id);
    },
    index() {
      return scenes.findIndex(s => s.id === this.id);
    },
    prevId() {
      return this.index > 0 ? scenes[this.index - 1].id : '';
    },
    nextId() {
      return this.index >= 0 && this.index < scenes.length - 1 ? scenes[this.index + 1].id : '';
    },
    related() {
      return relatedTo(this.scene);
    },
  },
  watch: {
    scene: {
      immediate: true,
      handler(scene) {
        document.title = scene ? `${scene.title} · ${scene.show} | DatSin` : 'DatSin';
      },
    },
  },
  unmounted() {
    document.title = 'DatSin';
  },
  template,
};
