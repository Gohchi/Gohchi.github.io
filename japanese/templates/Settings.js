export default /*html*/`
  <div class="settings">
    <MainHeader
      title="SETTINGS"
      hideZoom="true"
    />

    <main>
      <section class="settings-intro">
        <p class="eyebrow">設定 · Settings</p>
        <p class="lead">
          These settings are saved in this browser. They control the behavior of the practices, the
          voice used for listening, and which words show up in each practice. The Pool button inside
          each practice edits the same lists.
        </p>
      </section>

      <section class="settings-voice">
        <p class="eyebrow">声 · Voice</p>
        <h2>Reading voice</h2>
        <p class="lead">
          The voice behind every Listen button, Auto listen and the kanji dialog.
          It is saved in this browser. Tap a voice to choose it, ▶ to hear it first.
        </p>

        <ul v-if="voiceStore.voices.length" class="voice-options">
          <li v-for="voice in voiceStore.voices" :key="voice.voiceURI" :class="{ on: isSelectedVoice(voice) }">
            <button
              type="button"
              class="voice-option"
              :aria-pressed="isSelectedVoice(voice)"
              @click="pickVoice(voice)"
            >
              <span class="voice-check" aria-hidden="true">{{ isSelectedVoice(voice) ? '●' : '○' }}</span>
              <span class="voice-name">{{ voice.name }}</span>
              <span class="voice-lang">{{ voice.lang }}<template v-if="voice.localService === false"> · online</template></span>
            </button>
            <button
              type="button"
              class="voice-preview"
              :title="'Hear ' + voice.name"
              :aria-label="'Hear ' + voice.name"
              @click="previewVoice(voice)"
            >▶</button>
          </li>
        </ul>
        <p v-else-if="voicesLoaded" class="voice-empty">
          No Japanese voices were found on this device. Install one in your system's language
          settings (or try another browser) and reload.
        </p>
        <p v-else class="voice-empty">Loading voices…</p>
      </section>

      <section class="settings-display">
        <p class="eyebrow">表示 · Display</p>
        <h2>Locked words</h2>

        <label class="settings-check">
          <input
            type="checkbox"
            :checked="showLocked.on"
            @change="showLocked.set($event.target.checked)"
          />
          <span>
            <strong>Show locked kanji and words</strong>
            <small>
              Words that still need kana you haven't learned appear grayed out in the Pool menus
              and in the "locked" notes of the kanji and word practices. Turn it off to see only
              what you can practice now. Locked words are never part of the practice either way.
            </small>
          </span>
        </label>
      </section>

      <section class="settings-typing">
        <p class="eyebrow">入力 · Typing</p>
        <h2>Kana from a QWERTY keyboard</h2>

        <label class="settings-check">
          <input
            type="checkbox"
            :checked="romajiInput.on"
            @change="romajiInput.set($event.target.checked)"
          />
          <span>
            <strong>Type kana with romaji letters</strong>
            <small>
              In the hiragana and katakana typing practices (keyboard and listen), letters turn into
              kana as you type: "sa" becomes さ (サ in the katakana sections), "kyo" becomes きょ,
              "kk" makes っ and "nn" makes ん. Turn it on if you use a standard keyboard instead of
              a Japanese one.
            </small>
          </span>
        </label>
      </section>

      <section class="settings-chibariyo">
        <p class="eyebrow">ちばりよ · Chibariyo</p>
        <h2>Chibariyo</h2>

        <label class="settings-check">
          <input
            type="checkbox"
            :checked="chibariyo.on"
            @change="chibariyo.set($event.target.checked)"
          />
          <span>
            <strong>I'm a Chibariyo student</strong>
            <small>
              Turns on the filters and options made for Chibariyo students, like the weekly
              "chibariyo-week" tags in the Pool menus and on the word cards. Off by default.
            </small>
          </span>
        </label>
      </section>

      <section class="settings-pools">
        <p class="eyebrow">漢字プール · Kanji pools</p>
        <h2>Kanji listed in the practices</h2>
        <p class="lead">
          Choose which words show up in each practice. Changes are saved right away and apply
          the next time you open that practice. The Pool button inside each practice edits
          the same lists.
        </p>
        <div class="chip-row" role="tablist" aria-label="Pool">
          <button
            v-for="chip in poolChips" :key="chip.id"
            type="button"
            role="tab"
            class="s-chip"
            :class="{ on: pool === chip.id }"
            :aria-selected="pool === chip.id"
            @click="pool = chip.id"
          >
            {{ chip.label }}
            <span class="count">{{ chip.on }}/{{ chip.total }}</span>
          </button>
        </div>

        <input
          v-model="query"
          type="search"
          class="settings-search"
          placeholder="Search word, reading or meaning..."
          aria-label="Search words"
          autocomplete="off"
        />

        <div class="filter-line">
          <span class="filter-name">JLPT</span>
          <div class="chip-row">
            <button
              v-for="level in levels" :key="level"
              type="button"
              class="s-chip small"
              :class="{ on: selectedLevels.includes(level) }"
              :aria-pressed="selectedLevels.includes(level)"
              @click="toggleLevel(level)"
            >{{ level }}</button>
          </div>
        </div>

        <div class="filter-line">
          <span class="filter-name">Status</span>
          <div class="chip-row">
            <button
              v-for="option in statusOptions" :key="option.key"
              type="button"
              class="s-chip small"
              :class="{ on: status === option.key }"
              @click="status = option.key"
            >{{ option.label }}</button>
          </div>
        </div>

        <div class="filter-line">
          <span class="filter-name">Memory</span>
          <div class="chip-row">
            <button
              v-for="option in memoryOptions" :key="option.key"
              type="button"
              class="s-chip small"
              :class="{ on: memory === option.key }"
              @click="memory = option.key"
            >{{ option.label }}</button>
          </div>
        </div>

        <div v-if="facetOptions.length" class="filter-line">
          <span class="filter-name">{{ currentPool.facetLabel }}</span>
          <div class="chip-row">
            <button
              type="button"
              class="s-chip small"
              :class="{ on: facet === 'all' }"
              @click="facet = 'all'"
            >All</button>
            <button
              v-for="option in facetOptions" :key="option.key"
              type="button"
              class="s-chip small"
              :class="{ on: facet === option.key }"
              @click="facet = option.key"
            >{{ option.label }}</button>
          </div>
        </div>

        <div class="settings-bar">
          <span class="settings-summary">
            {{ filteredRows.length }} of {{ rows.length }} words · {{ filteredOnCount }} in pool
          </span>
          <div class="bulk-actions">
            <button type="button" :disabled="!filteredRows.length" @click="bulk('include')">Include all</button>
            <button type="button" :disabled="!filteredRows.length" @click="bulk('exclude')">Exclude all</button>
            <button type="button" :disabled="!filteredRows.length" @click="bulk('invert')">Invert</button>
            <button v-if="activeFilterCount" type="button" class="clear" @click="clearFilters">Clear filters ({{ activeFilterCount }})</button>
          </div>
        </div>

        <router-link v-if="currentPool" :to="currentPool.route" class="practice-link">
          Practice {{ currentPool.label.toLowerCase() }} →
        </router-link>

        <div v-if="filteredRows.length" class="table-wrap">
          <table class="pool-table">
            <thead>
              <tr>
                <th class="col-check"></th>
                <th>Word</th>
                <th>Reading</th>
                <th class="col-meaning">Meaning</th>
                <th>JLPT</th>
                <th v-if="pool === 'all' || facetOptions.length">{{ pool === 'all' ? 'Pool' : currentPool.facetLabel }}</th>
                <th>Memory</th>
                <th>Access</th>
                <th class="col-requirement">To unlock</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="row in visibleRows" :key="row.rowKey"
                :class="{ off: !isOn(row), locked: row.locked }"
                :title="row.detail"
                @click="toggle(row)"
              >
                <td class="col-check">
                  <input
                    type="checkbox"
                    :checked="isOn(row)"
                    :aria-label="'Include ' + row.word + ' in the pool'"
                    @click.stop
                    @change="toggle(row)"
                  />
                </td>
                <td class="col-word">{{ row.word }}</td>
                <td class="col-reading">{{ row.reading }}</td>
                <td class="col-meaning">{{ row.meaning }}</td>
                <td class="col-level">
                  <span v-if="row.level" class="level-pill" :class="'lv-' + row.level">{{ row.level }}</span>
                  <span v-else class="muted">—</span>
                </td>
                <td v-if="pool === 'all' || facetOptions.length" class="col-pool">
                  <template v-if="pool === 'all'">
                    {{ poolLabels[row.poolId] }}<small v-if="row.facetShort"> · {{ row.facetShort }}</small>
                  </template>
                  <template v-else>{{ row.facetShort }}</template>
                </td>
                <td class="col-memory">
                  <span
                    v-for="n in MAX_MEMORY" :key="n"
                    class="memory-dot"
                    :class="{ filled: n <= row.memory }"
                  ></span>
                </td>
                <td class="col-access">
                  <span class="access-pill" :class="row.locked ? 'is-locked' : 'is-open'">{{ row.locked ? '🔒 Locked' : '✓ Open' }}</span>
                </td>
                <td class="col-requirement">
                  <template v-if="row.requirement">{{ row.requirement }}</template>
                  <span v-else class="muted">—</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <button
          v-if="filteredRows.length > visibleRows.length"
          type="button"
          class="show-more"
          @click="limit += PAGE_SIZE"
        >Show more ({{ filteredRows.length - visibleRows.length }} left)</button>

        <article v-if="!filteredRows.length" class="empty-list">
          <h2>No words found</h2>
          <p>Try a different search or clear the filters.</p>
          <button type="button" class="show-more" @click="clearFilters">Clear filters</button>
        </article>
      </section>
    </main>
  </div>
`;