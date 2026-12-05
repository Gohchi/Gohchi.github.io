import { createApp } from 'vue';

import Book from './modules/Book.js';
import Element from './modules/Element.js';
import ProjectCard from 'components/ProjectCard.js';
import groups from 'data/projects.js';

const ABOUT_ME_URL = 'devontrain';
const CONTACT_URL = 'https://github.com/Gohchi';

// Old links (welcome#about-me, welcome#contact) used to open these pages from the menu.
const OLD_LINKS = { 'about-me': ABOUT_ME_URL, contact: CONTACT_URL };
const oldLink = OLD_LINKS[window.location.hash.substring(1)];
if (oldLink) window.location.replace(oldLink);

const app = createApp({
  components: {
    Book,
    Element,
    ProjectCard,
  },
  data() {
    return {
      bgSvgMode: false,
      showBook: false,
      aboutMeUrl: ABOUT_ME_URL,
      contactUrl: CONTACT_URL,
      groups,
    };
  },
});

app.mount('#app');
