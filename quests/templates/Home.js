export default /*html*/`
  <AppHeader />

  <main class="page">
    <div v-if="!groups.length" class="empty">
      <p class="empty-icon" aria-hidden="true">🏕️</p>
      <h2>No hay quests activas</h2>
      <p class="muted">Hora de descansar junto al fuego, o de empezar una nueva.</p>
    </div>

    <section v-for="group in groups" :key="group.type.id" class="group">
      <h2><span aria-hidden="true">{{ group.type.icon }}</span> {{ group.type.label }}</h2>
      <QuestCard v-for="quest in group.quests" :key="quest.id" :quest="quest" />
    </section>
  </main>

  <button type="button" class="button fab" @click="creating = true"><span aria-hidden="true">+</span> Nueva quest</button>
  <BottomNav />

  <ModalShell :open="creating" label="Nueva quest" @close="creating = false">
    <QuestForm @save="create" />
  </ModalShell>
`;
