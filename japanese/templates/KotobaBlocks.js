export default /*html*/`
  <div class="games kotoba">
    <MainHeader title="ことばブロック" hideFurigana="true" hideZoom="true"></MainHeader>

    <main>
      <!-- ===================== start ===================== -->
      <template v-if="status === 'start'">
        <section class="games-intro">
          <p class="eyebrow">ことばブロック · Kotoba Blocks</p>
          <h1>Stack the blocks, spell the words</h1>
          <p class="lead">
            Pieces fall with a character on every block. Spell a word along a row (left → right) or down a
            column (top → bottom, like vertical writing) and it disappears. Full rows clear too.
            Words are {{ MIN_WORD }}–{{ MAX_WORD }} blocks long.
          </p>
          <router-link to="/games" class="go-back">← All games</router-link>
        </section>

        <fieldset class="kb-modes">
          <legend>Mode</legend>
          <div class="tutti-choices">
            <label v-for="m in MODES" :key="m.id" class="tutti-choice" :class="{ on: mode === m.id }">
              <input type="radio" name="kb-mode" :value="m.id" v-model="mode" />
              <strong lang="ja">{{ m.jp }}</strong> {{ m.label }}
              <small>{{ m.text }}</small>
              <small v-if="best[m.id]">Best: {{ best[m.id] }}</small>
            </label>
          </div>
        </fieldset>

        <ul class="kb-help">
          <li><kbd>←</kbd> <kbd>→</kbd> move · <kbd>↑</kbd> or <kbd>X</kbd> rotate · <kbd>↓</kbd> drop faster · <kbd>Space</kbd> drop · <kbd>P</kbd> pause</li>
          <li>On a phone, use the buttons under the board.</li>
          <li>"Coming up" lists words the next blocks can spell. Every {{ WORDS_PER_LEVEL }} words the level goes up and pieces fall faster.</li>
        </ul>

        <div class="tutti-actions">
          <button type="button" class="tutti-button primary" @click="start">Start · {{ wordCount }} words</button>
        </div>
      </template>

      <!-- ===================== playing / paused ===================== -->
      <section v-else-if="status === 'playing' || status === 'paused'" class="kb-game">
        <div class="kb-layout">
          <BlockBoard
            :board="board"
            :piece="piece"
            :ghost-drop="ghostDrop"
            :flash="flash"
            :paused="status === 'paused'"
          />

          <aside class="kb-side">
            <dl class="kb-stats">
              <div><dt>Score</dt><dd>{{ score }}</dd></div>
              <div><dt>Level</dt><dd>{{ level }}</dd></div>
              <div><dt>Words</dt><dd>{{ found.length }}</dd></div>
            </dl>
            <div class="kb-next">
              <span class="kb-label">Next</span>
              <BlockBoard :board="nextBoard" class="kb-mini" />
            </div>
            <div class="kb-upcoming">
              <span class="kb-label">Coming up</span>
              <span v-for="word in upcoming" :key="word" class="pending-chip" lang="ja">{{ word }}</span>
            </div>
          </aside>
        </div>

        <div class="kb-toast" aria-live="polite">
          <template v-if="toast">
            <ruby v-if="toast.reading" lang="ja">{{ toast.word }}<rt>{{ toast.reading }}</rt></ruby>
            <strong v-else lang="ja">{{ toast.word }}</strong>
            <span v-if="toast.meaning"> · {{ toast.meaning }}</span>
            <span v-if="toast.combo > 1" class="kb-combo">combo ×{{ toast.combo }}</span>
          </template>
        </div>

        <div class="kb-controls" role="group" aria-label="Controls">
          <button type="button" class="kb-key" aria-label="Move left" @click="left">◀</button>
          <button type="button" class="kb-key" aria-label="Rotate" @click="turn">⟳</button>
          <button type="button" class="kb-key" aria-label="Move right" @click="right">▶</button>
          <button type="button" class="kb-key" aria-label="Drop faster" @click="softDrop">▼</button>
          <button type="button" class="kb-key" aria-label="Drop" @click="hardDrop">⤓</button>
          <button type="button" class="kb-key small" :aria-label="status === 'paused' ? 'Resume' : 'Pause'" @click="togglePause">{{ status === 'paused' ? '▶︎' : '⏸' }}</button>
        </div>

        <div class="tutti-actions">
          <button type="button" class="tutti-button small" @click="quit">Quit</button>
        </div>

        <section class="kb-made">
          <h2>Words made <small>({{ found.length }})</small></h2>
          <p v-if="!found.length" class="xp-caption">None yet. Line up the characters of a word in a row or a column.</p>
          <FoundWords v-else :items="recentFound" />
        </section>
      </section>

      <!-- ===================== game over ===================== -->
      <section v-else class="tutti-final kb-over">
        <p class="eyebrow">Game over · {{ modeInfo.label }}</p>
        <h1>{{ score }} points</h1>
        <p class="lead">
          {{ found.length }} words · {{ lines }} full rows · level {{ level }}
          <strong v-if="newRecord"> · New best! 🎉</strong>
          <template v-else-if="best[mode]"> · Best {{ best[mode] }}</template>
        </p>

        <template v-if="uniqueFound.length">
          <h2>Words you made</h2>
          <FoundWords :items="uniqueFound" />
        </template>

        <div class="tutti-actions">
          <button type="button" class="tutti-button" @click="quit">Change mode</button>
          <button type="button" class="tutti-button primary" @click="start">Play again</button>
        </div>
      </section>
    </main>
  </div>
`;
