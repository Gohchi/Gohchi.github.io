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
          <legend>Categories</legend>
          <div class="tutti-columns">
            <button type="button" class="tutti-pill" :class="{ on: !categories.length }" :aria-pressed="!categories.length" @click="categories = []">All words</button>
            <label v-for="item in categoryOptions" :key="item.id" class="tutti-pill" :class="{ on: categories.includes(item.id) }">
              <input type="checkbox" :value="item.id" v-model="categories" />
              {{ item.label }}
            </label>
          </div>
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

        <p class="ws-best">{{ best === null ? 'No best time for this choice yet.' : 'Best time for this choice: ' + timeText(best) }}</p>

        <div class="tutti-actions">
          <button type="button" class="tutti-button primary" @click="start">Start</button>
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

          <ul class="ws-words" aria-label="Words to find">
            <li v-for="item in words" :key="item.word" :class="{ found: item.found }">
              <span v-if="item.found" aria-label="Found">✓</span>
              <strong v-if="clue === 'kana' || item.found" lang="ja">{{ item.word }}</strong>
              <span v-if="clue === 'meaning' || item.found">{{ item.meaning }}</span>
            </li>
          </ul>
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
