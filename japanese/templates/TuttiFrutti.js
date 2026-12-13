export default /*html*/`
  <div class="games tutti">
    <MainHeader title="TUTTI FRUTTI" hideFurigana="true" hideZoom="true"></MainHeader>

    <main>
      <p v-if="error" class="tutti-error" role="alert">{{ error }}</p>

      <!-- ===================== start ===================== -->
      <template v-if="screen === 'start'">
        <section class="games-intro">
          <p class="eyebrow">あいうえおゲーム · Tutti Frutti</p>
          <h1>One letter, every column</h1>
          <p class="lead">
            A kana (or a kanji) is drawn. Fill each column — a name, a food, a color... — with a word that
            starts with it. Unique answers score 10, repeated ones 5. Press STOP when you are done, then
            everyone checks the answers.
          </p>
          <router-link to="/games" class="go-back">← All games</router-link>
        </section>

        <div class="tutti-actions">
          <button type="button" class="tutti-button primary" @click="openSetup('solo')">🎯 Play solo</button>
          <button type="button" class="tutti-button" :disabled="!user" @click="openSetup('host')">🌐 Host an online game</button>
        </div>

        <p v-if="best.hiragana || best.katakana || best.kanji" class="tutti-best">
          Solo best (points per round):
          <template v-for="mode in MODES" :key="mode.id">
            <span v-if="best[mode.id] != null" class="pending-chip">{{ mode.label }} {{ best[mode.id] }}</span>
          </template>
        </p>

        <section class="tutti-open">
          <h2>Open games</h2>
          <div v-if="!user" class="tutti-signin">
            <p>Sign in with Google to host a game or join one. Your name comes from your profile.</p>
            <button type="button" class="tutti-button" :disabled="authBusy" @click="signIn">Sign in with Google</button>
          </div>
          <template v-else>
            <p v-if="!openLoaded" class="xp-caption">Looking for games...</p>
            <p v-else-if="!openSessions.length" class="xp-caption">No open games right now. Host one and share the link!</p>
            <ul v-else class="tutti-session-list">
              <li v-for="s in openSessions" :key="s.id">
                <div>
                  <strong>{{ s.hostName }}</strong>
                  <span class="pending-chip">{{ modeLabel(s.mode) }}<template v-if="s.mode === 'kanji'"> {{ s.kanjiLevel }}</template></span>
                  <div class="xp-caption" lang="ja">{{ columnsText(s.columns) }}</div>
                  <div class="xp-caption">{{ s.playerUids.length }}/{{ MAX_PLAYERS }} players · {{ s.rounds }} rounds · {{ s.roundSeconds }}s</div>
                </div>
                <button
                  type="button"
                  class="tutti-button small"
                  :disabled="busy || (s.playerUids.length >= MAX_PLAYERS && !s.playerUids.includes(uid))"
                  @click="s.playerUids.includes(uid) ? $router.push('/games/tutti-frutti/' + s.id) : join(s.id)"
                >{{ s.playerUids.includes(uid) ? 'Open' : 'Join' }}</button>
              </li>
            </ul>
          </template>
        </section>
      </template>

      <!-- ===================== setup (solo or host) ===================== -->
      <section v-else-if="screen === 'setup'" class="tutti-setup">
        <h1>{{ setupFor === 'solo' ? 'Solo game' : 'Host an online game' }}</h1>

        <fieldset>
          <legend>Mode</legend>
          <div class="tutti-choices">
            <label v-for="mode in MODES" :key="mode.id" class="tutti-choice" :class="{ on: settings.mode === mode.id }">
              <input type="radio" name="tutti-mode" :value="mode.id" v-model="settings.mode" />
              <strong lang="ja">{{ mode.jp }}</strong> {{ mode.label }}
              <small>{{ mode.text }}</small>
            </label>
          </div>
          <div v-if="settings.mode === 'kanji'" class="tutti-inline">
            <span>Kanji up to</span>
            <label v-for="level in KANJI_LEVELS" :key="level" class="tutti-pill" :class="{ on: settings.kanjiLevel === level }">
              <input type="radio" name="tutti-level" :value="level" v-model="settings.kanjiLevel" />{{ level }}
            </label>
          </div>
        </fieldset>

        <fieldset>
          <legend>Columns <small>({{ settings.columns.length }}/{{ MAX_COLUMNS }})</small></legend>
          <div class="tutti-columns">
            <button
              v-for="column in ALL_COLUMNS" :key="column.id"
              type="button"
              class="tutti-pill"
              :class="{ on: settings.columns.includes(column.id) }"
              :aria-pressed="settings.columns.includes(column.id)"
              :disabled="!settings.columns.includes(column.id) && settings.columns.length >= MAX_COLUMNS"
              @click="toggleColumn(column.id)"
            ><span lang="ja">{{ column.jp }}</span> · {{ column.en }}</button>
          </div>
          <button type="button" class="linklike" @click="resetColumns">Back to the default columns</button>
        </fieldset>

        <fieldset>
          <legend>Rounds and time</legend>
          <div class="tutti-inline">
            <span>Rounds</span>
            <label v-for="count in ROUND_COUNTS" :key="count" class="tutti-pill" :class="{ on: customRounds === '' && settings.rounds === count }">
              <input type="radio" name="tutti-rounds" :value="count" v-model.number="settings.rounds" @change="customRounds = ''" />{{ count }}
            </label>
            <label class="tutti-custom" :class="{ on: customRounds !== '' }">
              <span class="visually-hidden">Custom number of rounds</span>
              <input type="number" inputmode="numeric" :min="ROUNDS_MIN" :max="ROUNDS_MAX" step="1" placeholder="Custom"
                     :value="customRounds"
                     @input="setCustom('rounds', $event.target.value)"
                     @change="fixCustom" />
            </label>
            <small class="tutti-range">{{ ROUNDS_MIN }}–{{ ROUNDS_MAX }}</small>
          </div>
          <div class="tutti-inline">
            <span>Time</span>
            <label v-for="seconds in ROUND_SECONDS" :key="seconds" class="tutti-pill" :class="{ on: customSeconds === '' && settings.roundSeconds === seconds }">
              <input type="radio" name="tutti-time" :value="seconds" v-model.number="settings.roundSeconds" @change="customSeconds = ''" />{{ seconds }}s
            </label>
            <label class="tutti-custom" :class="{ on: customSeconds !== '' }">
              <span class="visually-hidden">Custom seconds per round</span>
              <input type="number" inputmode="numeric" :min="SECONDS_MIN" :max="SECONDS_MAX" step="5" placeholder="Custom"
                     :value="customSeconds"
                     @input="setCustom('roundSeconds', $event.target.value)"
                     @change="fixCustom" />s
            </label>
            <small class="tutti-range">{{ SECONDS_MIN }}–{{ SECONDS_MAX }}s</small>
          </div>
        </fieldset>

        <div class="tutti-actions">
          <button type="button" class="tutti-button" @click="setupFor = ''">← Back</button>
          <button type="button" class="tutti-button primary" :disabled="busy" @click="confirmSetup">
            {{ setupFor === 'solo' ? 'Start' : 'Create game' }}
          </button>
        </div>
      </section>

      <!-- ===================== online: states ===================== -->
      <p v-else-if="screen === 'loading'" class="xp-caption">Loading the game...</p>

      <section v-else-if="screen === 'gone'" class="tutti-message">
        <h1>This game is over</h1>
        <p>The host closed it, or the link is wrong.</p>
        <router-link to="/games/tutti-frutti" class="go-back">← Open games</router-link>
      </section>

      <section v-else-if="screen === 'signin'" class="tutti-message">
        <h1>Sign in to play</h1>
        <p>Online games need Google sign-in. Your name comes from your profile.</p>
        <button type="button" class="tutti-button primary" :disabled="authBusy" @click="signIn">Sign in with Google</button>
      </section>

      <section v-else-if="screen === 'closed'" class="tutti-message">
        <h1>This game already started</h1>
        <p>Only the players who joined in the lobby can play it.</p>
        <router-link to="/games/tutti-frutti" class="go-back">← Open games</router-link>
      </section>

      <!-- ===================== online: lobby ===================== -->
      <section v-else-if="screen === 'lobby'" class="tutti-lobby">
        <p class="eyebrow">Lobby</p>
        <h1>{{ session.hostName }}'s game</h1>
        <p class="xp-caption">
          {{ modeLabel(session.mode) }}<template v-if="session.mode === 'kanji'"> (up to {{ session.kanjiLevel }})</template>
          · {{ session.rounds }} rounds · {{ session.roundSeconds }}s each
        </p>
        <p class="tutti-columns-line" lang="ja">{{ columnsText(session.columns) }}</p>

        <h2>Players ({{ players.length }}/{{ MAX_PLAYERS }})</h2>
        <ul class="tutti-players">
          <li v-for="player in players" :key="player.uid">
            <span>{{ player.name }}<template v-if="player.host"> 👑</template><template v-if="player.uid === uid"> (you)</template></span>
            <button v-if="isHost && !player.host" type="button" class="linklike" @click="kick(player.uid)">Remove</button>
          </li>
        </ul>

        <div class="tutti-actions">
          <template v-if="isHost">
            <button type="button" class="tutti-button" :disabled="busy" @click="leave">Close game</button>
            <button type="button" class="tutti-button primary" :disabled="busy" @click="start">Start{{ players.length === 1 ? ' (alone)' : '' }}</button>
          </template>
          <template v-else-if="isMember">
            <button type="button" class="tutti-button" :disabled="busy" @click="leave">Leave</button>
            <span class="xp-caption">Waiting for the host to start...</span>
          </template>
          <button v-else type="button" class="tutti-button primary" :disabled="busy || players.length >= MAX_PLAYERS" @click="join(id)">Join</button>
        </div>
        <p class="xp-caption">Share this page's link: anyone signed in can join from it or from the open games list.</p>
      </section>

      <!-- ===================== a round (solo or online) ===================== -->
      <section v-else-if="screen === 'round' || screen === 'solo-playing'" class="tutti-round">
        <div class="tutti-round-head">
          <span class="xp-caption">Round {{ game.n }}/{{ game.rounds }} · {{ modeInfo.label }}</span>
          <GameTimer :ends-at="game.endsAt" :running="true" @end="onTimeUp" />
        </div>

        <div class="tutti-letter" lang="ja" :aria-label="'Letter: ' + game.letter">
          <ruby v-if="letterReading">{{ game.letter }}<rt>{{ letterReading }}</rt></ruby>
          <template v-else>{{ game.letter }}</template>
        </div>
        <p class="tutti-hint xp-caption">{{ modeInfo.text }}</p>

        <TuttiAnswerGrid
          :columns="game.columns"
          :letter="game.letter"
          :mode="game.mode"
          :answers="answers"
          :disabled="busy"
          @answer="onAnswer"
        />

        <div class="tutti-actions">
          <button v-if="solo" type="button" class="tutti-button" @click="quitSolo">Quit</button>
          <button v-else type="button" class="tutti-button" :disabled="busy" @click="leave">{{ isHost ? 'Close game' : 'Leave' }}</button>
          <button type="button" class="tutti-button stop" :disabled="!allFilled || busy" @click="pressStop()">
            STOP!
          </button>
        </div>
        <p v-if="!allFilled" class="xp-caption tutti-hint">STOP opens when every column has an answer.</p>
      </section>

      <!-- ===================== review (solo or online) ===================== -->
      <section v-else-if="screen === 'review' || screen === 'solo-review'" class="tutti-review-screen">
        <p class="eyebrow">Round {{ game.n }}/{{ game.rounds }} · <span lang="ja">{{ game.letter }}</span></p>
        <h1>{{ solo ? 'Check your answers' : stoppedByName }}</h1>
        <p class="lead">
          <template v-if="solo">Tap an answer that isn't really a word for its column, to mark it wrong. Answers that don't match the letter are out already.</template>
          <template v-else>Tap an answer you think is wrong. It is out when more than half of the other players reject it. Answers that don't match the letter are out already.</template>
        </p>

        <TuttiReviewTable
          :columns="game.columns"
          :players="players"
          :cells="review.cells"
          :totals="review.totals"
          :my-uid="solo ? 'me' : uid"
          :my-rejects="myRejects"
          :can-vote="true"
          :solo="Boolean(solo)"
          @toggle="toggleReject"
        />

        <div class="tutti-actions">
          <button v-if="solo" type="button" class="tutti-button primary" @click="finishSoloReview">
            {{ isLastRound ? 'See results' : 'Next round →' }}
          </button>
          <template v-else>
            <button type="button" class="tutti-button" :disabled="busy" @click="leave">{{ isHost ? 'Close game' : 'Leave' }}</button>
            <button v-if="isHost" type="button" class="tutti-button primary" :disabled="busy" @click="nextRound">
              {{ isLastRound ? 'See results' : 'Next round →' }}
            </button>
            <span v-else class="xp-caption">The host moves on when everyone is done.</span>
          </template>
        </div>
      </section>

      <!-- ===================== final ===================== -->
      <section v-else-if="screen === 'solo-finished'" class="tutti-final">
        <p class="eyebrow">Results</p>
        <h1>{{ soloTotal }} points</h1>
        <p class="lead">
          {{ (soloTotal / solo.history.length).toFixed(1) }} per round in {{ modeInfo.label }}.
          <strong v-if="newRecord">New best! 🎉</strong>
        </p>
        <ol class="tutti-history">
          <li v-for="round in solo.history" :key="round.n"><span lang="ja">{{ round.letter }}</span> · {{ round.total }} pts</li>
        </ol>
        <div class="tutti-actions">
          <button type="button" class="tutti-button" @click="quitSolo">Done</button>
          <button type="button" class="tutti-button primary" @click="startSolo">Play again</button>
        </div>
      </section>

      <section v-else-if="screen === 'finished'" class="tutti-final">
        <p class="eyebrow">Results</p>
        <h1>🏆 {{ ranking[0]?.name }}</h1>
        <ol class="tutti-ranking">
          <li v-for="(player, index) in ranking" :key="player.uid" :class="{ me: player.uid === uid }">
            <span>{{ ['🥇', '🥈', '🥉'][index] || (index + 1) + '.' }} {{ player.name }}</span>
            <strong>{{ player.score }}</strong>
          </li>
        </ol>
        <p v-if="session.history?.length" class="xp-caption" lang="ja">
          Letters: {{ session.history.map(r => r.letter).join(' · ') }}
        </p>
        <div class="tutti-actions">
          <button type="button" class="tutti-button" :disabled="busy" @click="leave">{{ isHost ? 'Close game' : 'Leave' }}</button>
          <button v-if="isHost" type="button" class="tutti-button primary" :disabled="busy" @click="again">Play again</button>
        </div>
      </section>
    </main>
  </div>
`;
