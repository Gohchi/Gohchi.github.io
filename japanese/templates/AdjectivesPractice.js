export default /*html*/`
  <div class="adjectives-practice practice-sections">
    <MainHeader title="ADJECTIVE PRACTICE" hideZoom="true">
      <div class="keyboard-toolbar-buttons">
        <div class="toolbar-group">
          <FilterMenu
            label="JLPT"
            title="JLPT levels"
            :options="levelOptions"
            :modelValue="selectedLevels"
            @update:modelValue="setLevels"
          />
          <FilterMenu
            label="Type"
            title="Adjective types"
            :options="adjTypes"
            :modelValue="selectedTypes"
            @update:modelValue="setTypes"
          />
          <KanjiPoolMenu
            label="Pool"
            title="Choose which adjectives to practice"
            emptyText="No adjectives for the selected JLPT levels and types."
            :items="poolItems"
            :excluded="excludedAdjectives"
            @update:excluded="setExcluded"
          />
          <div class="icon-button keyboard-icon" title="Type mode" v-if="inputMode === 'choice'" @click="setInputMode('type')"></div>
          <div class="icon-button check-icon" title="Options mode" v-if="inputMode === 'type'" @click="setInputMode('choice')"></div>
        </div>
      </div>
    </MainHeader>

    <main>
      <div class="card choice-card" :class="feedbackClass">
        <template v-if="targetAdj">
          <WordCorner :word="targetAdj.dictionary" :level="targetAdj.level" />

          <InfoIcons
            :streak="streak"
            :score="score"
            :mastered="adjStats"
            :memory="adjMemory"
            :memory-max="MAX_MEMORY"
            :info="targetAdj.tags?.length ? [typeLabel, ...cleanTags(targetAdj.tags)] : typeLabel"
          />

          <!-- the reading goes only over the kanji (okurigana stays plain).
               It stays hidden in type mode, where the reading is the answer. -->
          <div class="prompt verb-prompt">
            <template v-if="furiganaStore.showFurigana && inputMode === 'choice'">
              <template v-for="(part, index) in promptParts" :key="index">
                <ruby v-if="part.rt">{{ part.text }}<rp>(</rp><rt>{{ part.rt }}</rt><rp>)</rp></ruby>
                <template v-else>{{ part.text }}</template>
              </template>
            </template>
            <template v-else>{{ targetAdj.dictionary }}</template>
          </div>

          <template v-if="inputMode === 'type'">
            <KanaSpellInput
              ref="typeInput"
              :key="spellRound"
              :answer="targetAdj.reading"
              @mistake="onMistake"
              @done="onSpelled"
              @next="newTarget"
            />
          </template>
          <template v-else>
            <div class="choice-grid verb-choice-grid">
              <button
                v-for="option in choiceOptions" :key="targetAdj.dictionary + option"
                class="choice-button"
                :class="{ correct: locked && option === targetAdj.meaning, wrong: wrongOptions.includes(option) }"
                :disabled="locked || wrongOptions.includes(option)"
                @click="chooseOption(option)"
              >{{ option }}</button>
            </div>
          </template>

          <div id="adj-status" :class="statusClass">{{ status }}</div>
        </template>

        <template v-else>
          <div :class="statusClass">{{ status || 'No adjectives match the selected filters or pool.' }}</div>
        </template>
      </div>

      <SessionHistory :entries="sessionHistory" />
    </main>

    <!-- actions live here so the card only keeps the exercise -->
    <footer class="practice-footer" v-if="targetAdj">
      <div class="row">
        <button v-if="inputMode === 'type'" @click="checkTypeAnswer">Check</button>
        <button @click="revealAnswer">Reveal</button>
        <button @click="newTarget">Skip</button>
        <button @click="resetScore">Reset</button>
      </div>
    </footer>
  </div>
`;