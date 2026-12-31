export default /*html*/`
  <div class="games wordsearch">
    <MainHeader title="ことばさがし" hideFurigana="true" hideZoom="true"></MainHeader>

    <main>
      <!-- ===================== start ===================== -->
      <template v-if="status === 'start'">
        <section class="games-intro">
          <p class="eyebrow">ことばさがし · Word Search</p>
          <h1>Find the hidden words</h1>
          <p class="lead">Drag across a word, or tap its first and last kana. Every kana has its own cell, small ゃ and っ too.</p>
          <router-link to="/games" class="go-back">← All games</router-link>
        </section>

        <div class="tutti-actions">
          <button type="button" class="tutti-button primary" @click="openSetup('solo')">🎯 Play solo</button>
          <button type="button" class="tutti-button" :disabled="!profileStore.user" @click="openSetup('host')">🌐 Host an online game</button>
          <router-link to="/games/word-search/leaderboard" class="tutti-button">🏆 Leaderboard</router-link>
        </div>

        <OpenGames :store="wordSearchSessions" path="/games/word-search" v-slot="{ session }">
          <span class="pending-chip">{{ details(session) }}</span>
          <div class="xp-caption">{{ session.playerUids.length }}/{{ session.maxPlayers }} players · {{ session.rounds }} rounds · {{ session.roundSeconds }}s</div>
        </OpenGames>
      </template>

      <!-- ===================== setup (solo or host) ===================== -->
      <template v-else-if="status === 'setup'">
        <h1>{{ setupFor === 'solo' ? 'Solo game' : 'Host an online game' }}</h1>
        <p v-if="error" class="tutti-error" role="alert">{{ error }}</p>

        <fieldset v-if="setupFor === 'host'" class="kb-modes">
          <legend>Rounds, time and players</legend>
          <NumberSettings :rows="ONLINE_SETTINGS" :settings="online" name="ws" @set="(field, value) => online[field] = value" />
        </fieldset>

        <fieldset class="kb-modes">
          <legend>Kana</legend>
          <div class="tutti-choices">
            <label v-for="m in MODES" :key="m.id" class="tutti-choice" :class="{ on: mode === m.id }">
              <input type="radio" name="ws-mode" :value="m.id" v-model="mode" />
              <strong lang="ja">{{ m.jp }}</strong> {{ m.label }}
              <small>{{ m.text }}</small>
            </label>
          </div>
        </fieldset>

        <fieldset class="kb-modes">
          <legend>JLPT level</legend>
          <PillPicker :modelValue="levels" :options="levelOptions" all="All levels" @update:modelValue="setLevels" />
        </fieldset>

        <fieldset class="kb-modes">
          <legend>Categories</legend>
          <div v-if="setupFor === 'host'" class="tutti-inline ws-per-round">
            <label class="tutti-pill" :class="{ on: !perRound }">
              <input type="radio" name="ws-per-round" :checked="!perRound" @change="choosePerRound(false)" />Same for every round
            </label>
            <label class="tutti-pill" :class="{ on: perRound }">
              <input type="radio" name="ws-per-round" :checked="perRound" @change="choosePerRound(true)" />Choose for each round
            </label>
          </div>

          <template v-if="setupFor === 'host' && perRound">
            <div v-for="n in rounds" :key="n" class="ws-round-categories" role="group" :aria-label="'Round ' + n">
              <strong>Round {{ n }}</strong>
              <CategoryPicker v-model="roundCategories[n - 1]" :mode="mode" />
            </div>
          </template>
          <CategoryPicker v-else v-model="categories" :mode="mode" />
          <small>Pick one or more, or leave it on All words.</small>
        </fieldset>

        <fieldset class="kb-modes">
          <legend>Word list</legend>
          <div class="tutti-choices">
            <label v-for="item in CLUES" :key="item.id" class="tutti-choice" :class="{ on: clue === item.id }">
              <input type="radio" name="ws-clue" :value="item.id" v-model="clue" />
              <strong>{{ item.label }}</strong>
              <small>{{ item.text }}</small>
            </label>
          </div>
        </fieldset>

        <fieldset class="kb-modes">
          <legend>Difficulty</legend>
          <div class="tutti-choices">
            <label v-for="d in DIFFICULTIES" :key="d.id" class="tutti-choice" :class="{ on: difficulty === d.id }">
              <input type="radio" name="ws-difficulty" :value="d.id" v-model="difficulty" />
              <strong>{{ d.label }}</strong>
              <small>{{ d.text }}</small>
            </label>
          </div>
        </fieldset>

        <p v-if="shortage" class="tutti-error" role="status">{{ shortage }}</p>
        <p v-else-if="setupFor === 'solo'" class="ws-best">{{ best === null ? 'No best time for this choice yet.' : 'Best time for this choice: ' + timeText(best) }}</p>

        <div class="tutti-actions">
          <button type="button" class="tutti-button" @click="status = 'start'">← Back</button>
          <button v-if="setupFor === 'solo'" type="button" class="tutti-button primary" :disabled="!!shortage" @click="start">Start</button>
          <button v-else type="button" class="tutti-button primary" :disabled="busy || !profileStore.user || !!shortage" @click="host">Create game</button>
        </div>
      </template>

      <!-- ===================== playing ===================== -->
      <template v-else-if="status === 'playing'">
        <div class="ws-head">
          <span class="game-timer" role="timer">⏱ {{ timeText(seconds) }}</span>
          <span>{{ foundCount }} / {{ words.length }} found</span>
        </div>

        <div class="ws-layout">
          <div class="ws-main">
            <WordSearchBoard :grid="grid" :found="outlines" :hints="hints" @select="onSelect" />
            <p class="ws-message" role="status">{{ message }}</p>
          </div>

          <WordSearchList :words="words" :clue="clue" />
        </div>

        <div class="tutti-actions">
          <button type="button" class="tutti-button small" :disabled="!!hintFor" @click="hint">Hint (+{{ HINT_SECONDS }} s)</button>
          <button type="button" class="tutti-button small" @click="start">New puzzle</button>
          <button type="button" class="tutti-button small" @click="quit">Quit</button>
        </div>
      </template>

      <!-- ===================== done ===================== -->
      <section v-else class="tutti-final">
        <p class="eyebrow">All {{ words.length }} words found</p>
        <h1>⏱ {{ timeText(seconds) }}</h1>
        <p class="lead">
          <template v-if="hintsUsed">{{ hintsUsed }} {{ hintsUsed === 1 ? 'hint' : 'hints' }} (+{{ hintsUsed * HINT_SECONDS }} s) · </template>
          <strong v-if="newRecord">New best! 🎉</strong>
          <template v-else>Best {{ timeText(best) }}</template>
        </p>

        <h2>Words you found</h2>
        <FoundWords :items="words" />

        <div class="tutti-actions">
          <button type="button" class="tutti-button" @click="quit">Change settings</button>
          <button type="button" class="tutti-button primary" @click="start">Play again</button>
        </div>
      </section>
    </main>
  </div>
`;
