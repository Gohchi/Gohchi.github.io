export default /*html*/`
  <div class="games">
    <MainHeader title="GAMES" hideFurigana="true" hideZoom="true"></MainHeader>

    <main>
      <section class="games-intro">
        <p class="eyebrow">ゲーム · Games</p>
        <h1>Play with what you know</h1>
        <p class="lead">Small games to use your kana, kanji and vocabulary. Some can be played online with friends.</p>
      </section>

      <div class="link-card-grid">
        <LinkCard
          v-for="game in games" :key="game.id"
          :to="game.to"
          :icon="game.icon"
          :title="game.title"
          :text="game.text + ' · ' + (game.players === '1' ? 'solo' : game.players + ' players')"
          heading="h2"
        />
      </div>
    </main>
  </div>
`;
