export default /*html*/`
  <AppHeader title="Historial" back="/" />

  <main class="page">
    <input v-if="questsStore.history.length" type="search" class="search" placeholder="Buscar quest o ítem…"
      aria-label="Buscar en el historial" :value="query" @input="query = $event.target.value">

    <div v-if="!questsStore.history.length" class="empty">
      <p class="empty-icon" aria-hidden="true">📖</p>
      <h2>El libro está en blanco</h2>
      <p class="muted">Las quests que completen van a quedar acá, listas para reactivar.</p>
    </div>
    <p v-else-if="!quests.length" class="empty muted">Nada coincide con "{{ query }}".</p>

    <section class="group">
      <QuestCard v-for="quest in quests" :key="quest.id" :quest="quest">
        <button type="button" class="button button-ghost" @click="questsStore.reactivate(quest)">Reactivar</button>
      </QuestCard>
    </section>
  </main>

  <BottomNav />
`;
