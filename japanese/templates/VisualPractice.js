export default /*html*/`
  <div class="visual-practice location-practice practice-sections">
    <MainHeader
      :title="title"
      hideZoom="true"
    >
      <div class="keyboard-toolbar-buttons">
        <div class="toolbar-group">
          <FilterMenu
            label="JLPT"
            title="JLPT levels"
            :options="levelOptions"
            :modelValue="selectedLevels"
            @update:modelValue="setLevels"
          />
          <KanjiPoolMenu
            label="Pool"
            title="Choose which words to practice"
            :emptyText="emptyText"
            :items="poolItems"
            :excluded="excludedWords"
            @update:excluded="setExcluded"
          />
          <button type="button"
            v-if="inputMode === 'choice'"
            class="icon-button words-toggle"
            :aria-pressed="script === 'kanji'"
            :title="script === 'kanji' ? 'Options in kanji (click for kana)' : 'Options in kana (click for kanji)'"
            @click.stop="toggleScript"
          >{{ script === 'kanji' ? '漢字' : 'かな' }}</button>
          <button type="button" class="icon-button keyboard-icon" title="Type mode" aria-label="Type mode" v-if="inputMode === 'choice'" @click.stop="setInputMode('type')"></button>
          <button type="button" class="icon-button check-icon" title="Options mode" aria-label="Options mode" v-if="inputMode === 'type'" @click.stop="setInputMode('choice')"></button>
        </div>
      </div>
    </MainHeader>

    <main>
      <div class="card choice-card" :class="feedbackClass">
        <template v-if="target">
          <WordCorner :word="target.word" :speech="target.reading" :level="target.level" />

          <InfoIcons
            :streak="streak"
            :score="score"
            :mastered="stats"
            :memory="memory"
            :memory-max="MAX_MEMORY"
          />

          <div class="verb-meaning" v-if="inputMode === 'type'">{{ target.meaning }}</div>

          <div class="vis-scene" role="img" :aria-label="'What is it? ' + target.meaning">
            <span v-if="scene.place" class="vis-place" aria-hidden="true">{{ scene.place.emoji }}</span>
            <span v-if="scene.swatch" class="vis-swatch" :style="{ '--swatch': scene.swatch }"></span>
            <span v-if="scene.emoji" class="vis-emoji" :class="{ small: scene.swatch }">{{ scene.emoji }}</span>
          </div>

          <div class="loc-sentence" lang="ja">
            <template v-for="(token, i) in sentence" :key="i">
              <span v-if="token.blank" class="loc-blank" :class="{ filled: locked || revealed }">
                <template v-if="locked || revealed">
                  <template v-for="(part, j) in rubyParts(target.word, target.reading)" :key="j">
                    <ruby v-if="part.rt && furiganaStore.showFurigana">{{ part.text }}<rp>(</rp><rt>{{ part.rt }}</rt><rp>)</rp></ruby>
                    <template v-else>{{ part.text }}</template>
                  </template>
                </template>
              </span>
              <template v-else v-for="(part, j) in rubyParts(token.text, token.reading || token.text)" :key="i + '-' + j">
                <ruby v-if="part.rt && furiganaStore.showFurigana">{{ part.text }}<rp>(</rp><rt>{{ part.rt }}</rt><rp>)</rp></ruby>
                <template v-else>{{ part.text }}</template>
              </template>
            </template>
          </div>

          <div class="verb-target-label">
            {{ inputMode === 'choice' ? 'Pick the word that fits the blank' : 'Spell the reading, kana by kana' }}
          </div>

          <template v-if="inputMode === 'type'">
            <KanaSpellInput
              ref="wordInput"
              :key="spellRound"
              :answer="target.reading"
              :readonly="locked"
              @mistake="onMistake"
              @done="onSpelled"
              @next="newTarget"
            />
          </template>
          <template v-else>
            <div class="choice-grid">
              <button
                v-for="option in options" :key="target.word + option.word"
                class="choice-button"
                lang="ja"
                :class="{ correct: locked && option.word === target.word, wrong: wrongOptions.includes(option.word) }"
                :disabled="locked || revealed || wrongOptions.includes(option.word)"
                @click.stop="chooseOption(option)"
              >
                <template v-if="script === 'kana'">{{ option.reading }}</template>
                <template v-else v-for="(part, j) in rubyParts(option.word, option.reading)" :key="j">
                  <ruby v-if="part.rt && furiganaStore.showFurigana">{{ part.text }}<rp>(</rp><rt>{{ part.rt }}</rt><rp>)</rp></ruby>
                  <template v-else>{{ part.text }}</template>
                </template>
              </button>
            </div>
          </template>
        </template>

        <template v-else>
          <div :class="statusClass">{{ status || emptyText }}</div>
        </template>
      </div>

      <SessionHistory :entries="sessionHistory" />
    </main>

    <footer class="practice-footer" v-if="target">
      <div class="row">
        <button v-if="inputMode === 'type'" @click="checkTyped">Check</button>
        <button @click="reveal">Reveal</button>
        <button @click="newTarget">Skip</button>
        <button @click="resetScore">Reset</button>
      </div>
    </footer>
  </div>
`;
