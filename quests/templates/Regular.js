export default /*html*/`
  <AppHeader />

  <main class="page">
    <div v-if="!questsStore.regulars.length" class="empty">
      <PixelIcon name="basket" :size="96" />
      <h2>No hay quests habituales</h2>
      <p class="muted">Son listas que no se terminan, como lo que va faltando en casa.</p>
    </div>

    <section class="group" aria-label="Quests habituales">
      <QuestCard v-for="quest in questsStore.regulars" :key="quest.id" :quest="quest" />
    </section>
  </main>

  <NewQuestButton regular />
  <BottomNav />
`;
