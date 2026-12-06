export default /*html*/`
  <div class="kana-keyboard practice-sections">
    <MainHeader
      title="KANA PRACTICE"
      hideFurigana="true"
      hideZoom="true"
    >
      <div class="keyboard-toolbar-buttons">
        <div class="toolbar-group">
          <button type="button" class="icon-button" :class="{ 'hiragana-icon': kanaMode === 'katakana', 'katakana-icon': kanaMode === 'hiragana' }" title="Kana mode" aria-label="Kana mode" @click="switchKanaMode()"></button>
          <button type="button" class="icon-button keyboard-icon" title="Type mode" aria-label="Type mode" v-if="inputMode === 'choice'" @click="setInputMode('type')"></button>
          <button type="button" class="icon-button check-icon" title="Options mode" aria-label="Options mode" v-if="inputMode === 'type'" @click="setInputMode('choice')"></button>
        </div>
      </div>
    </MainHeader>

    <main>
      <div class="card choice-card" :class="feedbackClass">
        <WordCorner :word="target" />

        <InfoIcons
          :streak="streak"
          :score="score"
          :last="last"
          :mastered="kanaStats"
          :memory="kanaMemory"
          :memory-max="MAX_MEMORY"
        />

        <div style="text-align:center">
          {{ inputMode === 'type' ? 'Type this kana:' : 'Which reading matches?' }}
        </div>
        <div id="prompt" class="prompt">{{ target }}</div>

        <div id="status" :class="statusClass">{{ status }}</div>

        <template v-if="inputMode === 'choice'">
          <div class="choice-grid">
            <button
              v-for="option in kanaOptions" :key="target + option.kana"
              class="choice-button"
              @click="chooseKanaOption(option)"
            >{{ option.romaji }}</button>
          </div>
        </template>

        <div class="row">
          <button @click="newTarget">Next</button>
          <button @click="resetScore">Reset</button>
          <button v-if="inputMode === 'type'" @click="focusInput">Focus</button>
        </div>
      </div>

      <input
        v-if="inputMode === 'type'"
        ref="capture" autocomplete="off" v-model="inputValue" @input="onInput" id="capture"
      />

      <SessionHistory :entries="sessionHistory" />
    </main>
  </div>
`;