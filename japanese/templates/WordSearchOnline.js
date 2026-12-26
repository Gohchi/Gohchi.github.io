export default /*html*/`
  <div class="games wordsearch">
    <MainHeader title="ことばさがし" hideFurigana="true" hideZoom="true"></MainHeader>

    <main>
      <p v-if="error" class="tutti-error" role="alert">{{ error }}</p>

      <OnlineNotice v-if="isNotice" :screen="screen" :back="HOME" />

      <!-- ===================== lobby ===================== -->
      <GameLobby
        v-else-if="screen === 'lobby'"
        :session="session" :max="session.maxPlayers" :uid="uid" :busy="busy"
        @start="next" @leave="leave" @join="join" @kick="kick"
      >
        <p class="xp-caption">{{ settingsText }}</p>
        <ul class="ws-category-lines">
          <li v-for="line in categoryLines" :key="line.title"><strong>{{ line.title }}</strong> {{ line.text }}</li>
        </ul>
        <template #mark="{ player }"><i class="ws-dot" :class="ringClass(player.color)"></i></template>
      </GameLobby>

      <!-- ===================== final ===================== -->
      <section v-else-if="screen === 'finished'" class="tutti-final">
        <p class="eyebrow">Results · words found</p>
        <GameRanking :players="players" :uid="uid" />
        <p><router-link to="/games/word-search/leaderboard" class="go-back">🏆 Leaderboard</router-link></p>
        <div class="tutti-actions">
          <button type="button" class="tutti-button" :disabled="busy" @click="leave">{{ isHost ? 'Close game' : 'Leave' }}</button>
          <button v-if="isHost" type="button" class="tutti-button primary" :disabled="busy" @click="again">Play again</button>
          <span v-else class="xp-caption">The host can start another game.</span>
        </div>
      </section>

      <!-- ===================== a board: playing, or its result ===================== -->
      <template v-else>
        <p class="ws-round-line">Round {{ number }}/{{ session.rounds }} · {{ roundCategoriesText }}</p>
        <div class="ws-head">
          <GameTimer v-if="screen === 'playing'" :key="n" :ends-at="endsAt" @end="end('time')" />
          <strong v-else>{{ resultTitle }}</strong>
          <span>{{ roundClaims.length }} / {{ words.length }} found</span>
        </div>

        <ul class="ws-scores" aria-label="Words found by each player">
          <li v-for="player in scoreboard" :key="player.uid" :class="{ me: player.uid === uid }">
            <i class="ws-dot" :class="ringClass(player.color)"></i>
            <span>{{ player.name }}</span>
            <strong>{{ player.score }}</strong>
          </li>
        </ul>

        <div class="ws-layout">
          <div class="ws-main">
            <WordSearchBoard :grid="grid" :found="outlines" @select="onSelect" />
            <p class="ws-message" role="status">{{ message }}</p>
          </div>
          <WordSearchList :words="words" :clue="session.clue" :reveal="screen === 'result'" />
        </div>

        <div class="tutti-actions">
          <button type="button" class="tutti-button small" :disabled="busy" @click="leave">{{ isHost ? 'Close game' : 'Leave' }}</button>
          <template v-if="screen === 'result'">
            <button v-if="isHost" type="button" class="tutti-button primary" :disabled="busy" @click="next">{{ isLastRound ? 'See results' : 'Next round →' }}</button>
            <span v-else class="xp-caption">Waiting for the host...</span>
          </template>
        </div>
      </template>
    </main>
  </div>
`;
