export default /*html*/`
  <div class="radicals-practice practice-sections">
    <MainHeader
      title="KANJI RADICALS"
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
            title="Choose which kanji to build"
            emptyText="No kanji for the selected JLPT levels."
            :items="poolItems"
            :excluded="excludedWords"
            @update:excluded="setExcluded"
          />
        </div>
      </div>
    </MainHeader>

    <main>
      <div class="card choice-card" :class="feedbackClass">
        <template v-if="target">
          <InfoIcons
            :streak="streak"
            :score="score"
            :mastered="stats"
            :memory="memory"
            :memory-max="MAX_MEMORY"
          />

          <div class="rad-clue">
            <span class="rad-level">{{ target.level }}</span>
            <strong>{{ target.meaning }}</strong>
            <span lang="ja" class="rad-reading">{{ target.reading }}</span>
            <button type="button" class="rad-listen" @click="listen" title="Listen" aria-label="Listen to the reading">🔊</button>
          </div>

          <div class="rad-box" :class="{ complete: done || revealed }">
            <template v-if="!(done || revealed)">
              <button
                v-for="(slot, i) in slots" :key="target.word + i"
                type="button"
                class="rad-slot"
                :class="{ frame: slot.rect.frame, filled: slot.filled, selected: i === selected && !slot.filled }"
                :style="slotStyle(slot.rect)"
                :aria-label="slotLabel(slot, i)"
                :aria-pressed="i === selected && !slot.filled"
                @click="selectSlot(i)"
              ><span v-if="slot.filled" lang="ja">{{ slot.part }}</span></button>
            </template>
            <div v-else class="rad-kanji" lang="ja">
              <PhraseToRuby :text="target.word"></PhraseToRuby>
            </div>
          </div>

          <div :class="statusClass" role="status">{{ status }}</div>

          <div class="rad-tiles" role="group" aria-label="Parts">
            <button
              v-for="(tile, i) in tiles" :key="target.word + tile.id"
              type="button"
              class="rad-tile"
              :class="{ used: tile.used, wrong: tile.wrongFor.includes(selected), shake: shaking === tile.id }"
              :disabled="tile.used || done || revealed || tile.wrongFor.includes(selected)"
              :aria-label="tile.part + ', ' + (RADICALS[tile.part]?.meaning || '')"
              @click="pickTile(tile)"
            >
              <small class="rad-key" aria-hidden="true">{{ i + 1 }}</small>
              <span class="rad-glyph" lang="ja">{{ tile.part }}</span>
              <small class="rad-meaning">{{ RADICALS[tile.part]?.meaning }}</small>
            </button>
          </div>
        </template>

        <template v-else>
          <div :class="statusClass">{{ status || 'No kanji in the selected pool.' }}</div>
        </template>
      </div>

      <SessionHistory :entries="sessionHistory" />
    </main>

    <footer class="practice-footer" v-if="target">
      <div class="row">
        <button @click="reveal">Reveal</button>
        <button @click="newTarget">Skip</button>
        <button @click="resetScore">Reset</button>
      </div>
    </footer>
  </div>
`;
