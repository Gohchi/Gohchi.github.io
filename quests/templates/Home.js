export default /*html*/`
  <AppHeader />

  <main class="page">
    <div v-if="!groups.length" class="empty">
      <PixelIcon name="tent" :size="96" />
      <h2>No hay quests activas</h2>
      <p class="muted">Hora de descansar junto al fuego, o de empezar una nueva.</p>
    </div>

    <section v-for="group in groups" :key="group.type.id" class="group">
      <h2><PixelIcon :name="group.type.icon" :size="24" /> {{ group.type.label }}</h2>
      <QuestCard v-for="quest in group.quests" :key="quest.id" :quest="quest" />
    </section>
  </main>

  <NewQuestButton />
  <BottomNav />
`;
