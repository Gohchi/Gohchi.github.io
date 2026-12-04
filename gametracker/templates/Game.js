export default /*html*/`
  <AppHeader :game="info" />

  <main v-if="!info" class="page">
    <div class="empty">
      <h2>Game not found</h2>
      <router-link to="/" class="button">See all games</router-link>
    </div>
  </main>

  <main v-else class="page" :style="{ '--accent': info.color }">
    <section class="game-hero">
      <p class="game-meta">{{ info.platform }} · {{ info.year }}</p>
      <h1>{{ info.title }}</h1>
      <p class="game-subtitle">{{ info.subtitle }}</p>
      <ProgressBar :done="stats.done" :total="stats.total" />
    </section>

    <nav class="section-tabs" aria-label="Sections">
      <router-link
        v-for="s in info.sections"
        :key="s.id"
        :to="{ name: 'game', params: { game: info.id, section: s.id } }"
        class="section-tab"
        :class="{ active: current.id === s.id }"
        :aria-current="current.id === s.id ? 'page' : null"
      >
        <span>{{ s.title }}</span>
        <small v-if="sectionStats(s)" class="muted">{{ sectionStats(s).done }}/{{ sectionStats(s).total }}</small>
        <small v-else class="muted">tool</small>
      </router-link>
    </nav>

    <p v-if="tool && current.intro" class="intro">{{ current.intro }}</p>

    <component :is="tool" v-if="tool" :key="current.id" />
    <TierSection v-else-if="current.type === 'tiers'" :key="current.id" :game-id="info.id" :section="current" />
    <ChecklistSection v-else :key="current.id" :game-id="info.id" :section="current" />

    <footer class="game-footer">
      <button type="button" class="link-button danger" :disabled="!stats.done" @click="reset">Clear {{ info.title }} progress</button>
    </footer>
  </main>
`;
