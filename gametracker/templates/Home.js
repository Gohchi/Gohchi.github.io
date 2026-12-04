export default /*html*/`
  <AppHeader />

  <main class="page">
    <section class="intro-block">
      <h1>Game Tracker</h1>
      <p class="muted">How to unlock things in the games I play, and what I've already done.</p>
    </section>

    <section v-for="series in SERIES" :key="series.id" class="series">
      <h2>{{ series.title }}</h2>
      <div class="game-grid">
        <GameCard v-for="game in series.games" :key="game.id" :game="game" />
      </div>
    </section>

    <BackupPanel />
  </main>
`;
