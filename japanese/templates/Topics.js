export default /*html*/`
  <div class="topics">
    <MainHeader
      title="TOPICS"
    >
      <PhraseToRuby zoom :text="'話題'"></PhraseToRuby>

      <div v-if="!topic" class="keyboard-toolbar-buttons topics-toolbar">
        <button
          type="button"
          class="topics-search-toggle"
          :class="{ open: searchOpen }"
          title="Search topics"
          aria-label="Search topics"
          :aria-expanded="searchOpen"
          @click.stop="toggleSearch"
        >
          🔍
          <span v-if="activeFilterCount" class="topics-badge">{{ activeFilterCount }}</span>
        </button>

        <div class="topics-search" :class="{ open: searchOpen }">
          <input
            ref="searchInput"
            v-model="query"
            type="search"
            class="topics-search-input"
            placeholder="Search topics..."
            aria-label="Search topics"
            autocomplete="off"
            enterkeyhint="search"
            @keydown.enter="onSearchEnter"
            @keydown.esc="onSearchEscape"
          />
          <FilterMenu
            label="Search in"
            title="Where to search"
            :options="scopeOptions"
            :modelValue="searchScope"
            @update:modelValue="setScope"
          />
          <button
            v-if="activeFilterCount"
            type="button"
            class="topics-clear"
            title="Clear filters"
            aria-label="Clear filters"
            @click="clearFilters()"
          >✕</button>
        </div>
      </div>
    </MainHeader>

    <main>
      <!-- ================= LIST ================= -->
      <template v-if="!topic">
        <div class="topic-filters" role="group" aria-label="JLPT level">
          <button
            type="button"
            class="topic-chip"
            :class="{ on: isLevelOn('all') }"
            :aria-pressed="isLevelOn('all')"
            @click="pickLevel('all')"
          >All levels</button>
          <button
            v-for="level in levels" :key="level"
            type="button"
            class="topic-chip level-chip"
            :class="['lvl-' + level, { on: isLevelOn(level) }]"
            :aria-pressed="isLevelOn(level)"
            :title="levelNames[level]"
            :aria-label="level + ' ' + levelNames[level] + ', ' + levelStats[level].read + ' of ' + levelStats[level].total + ' read'"
            @click="pickLevel(level)"
          >
            {{ level }}
            <span class="count">{{ levelStats[level].read }}/{{ levelStats[level].total }}</span>
          </button>
        </div>

        <div class="topic-filters" role="group" aria-label="Categories">
          <button
            v-for="option in categoryOptions" :key="option.key"
            type="button"
            class="topic-chip"
            :class="{ on: category === option.key }"
            :aria-pressed="category === option.key"
            @click="category = option.key"
          >
            {{ option.label }}
            <span class="count">{{ categoryCounts[option.key] }}</span>
          </button>
        </div>

        <div class="topic-summary">
          <span v-if="activeFilterCount">
            {{ filteredTopics.length }} / {{ topics.length }} topics ·
            <button type="button" class="linklike" @click="clearFilters()">clear filters</button>
          </span>
          <span v-else>{{ topics.length }} topics</span>
          <span v-if="readCount">
            ✓ {{ readCount }} read ·
            <button type="button" class="linklike" @click="resetRead()">reset</button>
          </span>
        </div>

        <button v-if="startHere" type="button" class="topic-start" @click="selectTopic(startHere.id)">
          <span class="topic-start-label">New here? Start with N5</span>
          <strong><PhraseToRuby :text="splitDash(startHere.title).main"></PhraseToRuby> →</strong>
        </button>

        <article v-if="filteredTopics.length === 0" class="unknown">
          <h2 class="title">No topics match</h2>
          <p class="subtitle">Try another search, or clear the filters to see everything.</p>
          <button class="go-back" @click.prevent="clearFilters()">Clear filters</button>
        </article>

        <section
          v-for="group in groups" :key="group.level || 'other'"
          class="topic-group"
          :class="group.level ? 'lvl-' + group.level : 'cat-resource'"
          :aria-labelledby="'topic-group-' + (group.level || 'other')"
        >
          <div class="topic-group-head">
            <h2 :id="'topic-group-' + (group.level || 'other')">
              <span v-if="group.level" class="level-pill" :class="'lv-' + group.level">{{ group.level }}</span>
              {{ group.name }}
            </h2>
            <template v-if="group.level">
              <span class="topic-group-count">{{ group.stats.read }} / {{ group.stats.total }} read</span>
              <span
                class="topic-progress"
                role="progressbar"
                :aria-valuenow="group.stats.percent"
                aria-valuemin="0"
                aria-valuemax="100"
                :aria-label="group.level + ' topics read'"
              ><span :style="{ width: group.stats.percent + '%' }"></span></span>
              <button
                v-if="group.stats.nextUnread && group.stats.read"
                type="button"
                class="linklike topic-group-continue"
                @click="selectTopic(group.stats.nextUnread.id)"
              >Continue →</button>
            </template>
          </div>

          <ul class="topic-list">
            <li v-for="card in group.cards" :key="card.id">
              <a
                :href="'#/topics/' + card.id"
                class="topic-preview"
                :class="['cat-' + card.category, { read: card.read }]"
                @click.prevent="selectTopic(card.id)"
              >
                <span class="topic-preview-top">
                  <span class="topic-kind">{{ card.icon }} {{ card.typeLabel }} · {{ card.categoryName }}</span>
                  <span v-if="card.read" class="read-mark" title="Read" aria-label="Read">✓</span>
                </span>

                <span class="topic-preview-title">
                  <PhraseToRuby :text="card.main"></PhraseToRuby><span v-if="card.alt" class="alt"> — <PhraseToRuby :text="card.alt"></PhraseToRuby></span>
                </span>

                <span v-if="card.topic.summary || card.topic.subtitle" class="topic-preview-subtitle">
                  <PhraseToRuby :text="card.topic.summary || card.topic.subtitle"></PhraseToRuby>
                </span>

                <span v-if="card.extraTags.length" class="tag-list">
                  <span v-for="tag in card.extraTags" :key="tag" class="tag">{{ tag }}</span>
                </span>
              </a>
            </li>
          </ul>
        </section>
      </template>

      <!-- ================= UNKNOWN ================= -->
      <template v-else-if="!currentTopic">
        <article class="unknown">
          <h1 class="title">Unknown topic</h1>
          <h2 class="subtitle">This topic doesn't exist.</h2>
          <button class="go-back" @click.prevent="backToList()">Back to topic list</button>
        </article>
      </template>

      <!-- ================= DETAIL ================= -->
      <template v-else>
        <div class="topic-bar">
          <button type="button" @click.prevent="backToList()" title="Back to topics (Esc)">&#8592; Topics</button>
          <span class="spacer"></span>
          <button
            type="button"
            :disabled="!prevTopic"
            title="Previous topic (←)"
            aria-label="Previous topic"
            @click="prevTopic && selectTopic(prevTopic.id)"
          >&#8249;</button>
          <span v-if="topicIndex >= 0" class="topic-position">
            <span v-if="currentMeta.level">{{ currentMeta.level }} · </span>{{ topicIndex + 1 }} / {{ navList.length }}
          </span>
          <button
            type="button"
            :disabled="!nextTopic"
            title="Next topic (→)"
            aria-label="Next topic"
            @click="nextTopic && selectTopic(nextTopic.id)"
          >&#8250;</button>
        </div>

        <article class="topic-article" :class="'cat-' + currentMeta.category" :style="zoomLevel">
          <div class="topic-head">
            <div class="topic-preview-top">
              <span class="topic-kind">{{ currentMeta.icon }} {{ currentMeta.typeLabel }} · {{ currentMeta.categoryName }}</span>
              <span v-if="currentMeta.level" class="level-pill" :class="'lv-' + currentMeta.level">{{ currentMeta.level }}</span>
            </div>

            <h1 class="topic-title">
              <PhraseToRuby :text="currentMeta.main"></PhraseToRuby><span v-if="currentMeta.alt" class="alt"> — <PhraseToRuby :text="currentMeta.alt"></PhraseToRuby></span>
            </h1>

            <ul v-if="leadLines.length > 1" class="lead-list">
              <li v-for="(line, lineIndex) in leadLines" :key="lineIndex">
                <PhraseToRuby :text="line"></PhraseToRuby>
              </li>
            </ul>
            <p v-else-if="currentTopic.subtitle" class="topic-lead">
              <PhraseToRuby :text="currentTopic.subtitle"></PhraseToRuby>
            </p>

            <p v-if="currentTopic.summary" class="topic-summary-box">
              <span class="summary-label">Key point</span>
              <PhraseToRuby :text="currentTopic.summary"></PhraseToRuby>
            </p>

            <div class="topic-head-foot">
              <div v-if="currentMeta.extraTags.length" class="tag-list">
                <span v-for="tag in currentMeta.extraTags" :key="tag" class="tag">{{ tag }}</span>
              </div>
              <button
                type="button"
                class="read-toggle"
                :class="{ on: currentMeta.read }"
                :aria-pressed="currentMeta.read"
                @click="toggleRead()"
              >{{ currentMeta.read ? '✓ Read' : 'Mark as read' }}</button>
            </div>

            <nav v-if="sections.length >= 3" class="topic-toc" aria-label="Sections">
              <button
                v-for="section in sections" :key="section.index"
                type="button"
                @click="scrollToSection(section.index)"
              ><PhraseToRuby :text="section.main"></PhraseToRuby></button>
            </nav>
          </div>

          <!-- standard: sections with examples -->
          <template v-if="currentTopic.type === 'standard'">
            <section
              v-for="(content, contentIndex) in currentTopic.content" :key="contentIndex"
              :id="'topic-section-' + contentIndex"
              class="topic-section"
            >
              <h2 v-if="content.heading" class="topic-section-title">
                <PhraseToRuby :text="splitDash(content.heading).main"></PhraseToRuby><span v-if="splitDash(content.heading).alt" class="alt"> — <PhraseToRuby :text="splitDash(content.heading).alt"></PhraseToRuby></span>
              </h2>

              <p v-if="content.text" class="topic-text"><PhraseToRuby :text="content.text"></PhraseToRuby></p>

              <p v-if="content.pattern" class="topic-pattern">
                <span class="pattern-label">Pattern</span>
                <code><PhraseToRuby :text="content.pattern"></PhraseToRuby></code>
              </p>

              <template v-if="content.example">
                <div class="example-label">{{ parseExamples(content.example).length > 1 ? 'Examples' : 'Example' }}</div>
                <ul class="example-list">
                  <li v-for="(ex, exIndex) in parseExamples(content.example)" :key="exIndex" class="example-item">
                    <div class="ex-jp" lang="ja"><PhraseToRuby :text="ex.jp"></PhraseToRuby></div>
                    <button
                      type="button"
                      class="ex-listen"
                      title="Listen"
                      aria-label="Listen to the example"
                      @click.stop="speak(ex.jp)"
                    >🔊</button>
                    <div v-if="ex.en" class="ex-en">{{ ex.en }}</div>
                  </li>
                </ul>
              </template>

              <div v-if="content.mistakes?.length" class="topic-mistakes">
                <div class="example-label">Common mistakes</div>
                <ul>
                  <li v-for="(mistake, mistakeIndex) in content.mistakes" :key="mistakeIndex">
                    <span class="mistake-wrong" lang="ja"><span class="mark" aria-label="Wrong">✗</span> <s><PhraseToRuby :text="mistake.wrong"></PhraseToRuby></s></span>
                    <span class="mistake-right" lang="ja"><span class="mark" aria-label="Right">✓</span> <PhraseToRuby :text="mistake.right"></PhraseToRuby></span>
                    <small v-if="mistake.why" class="mistake-why"><PhraseToRuby :text="mistake.why"></PhraseToRuby></small>
                  </li>
                </ul>
              </div>

              <aside v-if="content.notes" class="topic-notes">
                <span class="notes-label">Note</span>
                <p><PhraseToRuby :text="content.notes"></PhraseToRuby></p>
              </aside>
            </section>
          </template>

          <!-- resource: free text -->
          <template v-if="currentTopic.type === 'resource'">
            <p v-if="currentTopic.content" class="topic-text">
              <PhraseToRuby :text="currentTopic.content"></PhraseToRuby>
            </p>
          </template>

          <!-- list: filterable table -->
          <template v-if="currentTopic.type === 'list'">
            <input
              v-if="currentTopic.items.length > 8"
              v-model="listQuery"
              type="search"
              class="list-search"
              placeholder="Filter this list..."
              aria-label="Filter this list"
              autocomplete="off"
            />
            <p class="list-hint">Tap a row to hear it.</p>
            <ListOfItems :items="visibleItems"></ListOfItems>
            <p v-if="!visibleItems.length" class="topic-lead">No matches.</p>
          </template>

          <Sources
            v-if="currentTopic.sources?.length"
            :sources="currentTopic.sources"
          />
        </article>

        <nav class="topic-pager" aria-label="More topics">
          <button v-if="prevTopic" type="button" class="pager prev" @click="selectTopic(prevTopic.id)">
            <small>&#8592; Previous</small>
            <span>{{ splitDash(prevTopic.title).main }}</span>
          </button>
          <button v-if="nextTopic" type="button" class="pager next" @click="selectTopic(nextTopic.id)">
            <small>Next &#8594;</small>
            <span>{{ splitDash(nextTopic.title).main }}</span>
          </button>
        </nav>

        <TopicRecommendations
          :level="currentLevel"
          :topics="recommendedTopics"
          :levelDone="levelDone"
          :nextLevel="nextLevel"
          @select="selectTopic"
        />
      </template>
    </main>
  </div>
`;
