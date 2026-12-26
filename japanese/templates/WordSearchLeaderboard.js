export default /*html*/`
  <div class="games wordsearch">
    <MainHeader title="ことばさがし" hideFurigana="true" hideZoom="true"></MainHeader>

    <main>
      <section class="games-intro">
        <p class="eyebrow">ことばさがし · Word Search</p>
        <h1>Leaderboard</h1>
        <router-link to="/games/word-search" class="go-back">← Word Search</router-link>
      </section>

      <div v-if="!uid" class="tutti-message">
        <p>Sign in with Google to see the leaderboard and have your games counted.</p>
        <button type="button" class="tutti-button primary" :disabled="profileStore.authBusy" @click="profileStore.signIn()">Sign in with Google</button>
      </div>

      <template v-else>
        <div class="tutti-columns ws-tabs" role="group" aria-label="Difficulty">
          <button
            v-for="d in DIFFICULTIES" :key="d.id"
            type="button" class="tutti-pill" :class="{ on: difficulty === d.id }" :aria-pressed="difficulty === d.id"
            @click="difficulty = d.id"
          >{{ d.label }}</button>
        </div>

        <p v-if="error" class="tutti-error" role="alert">{{ error }}</p>
        <p v-else-if="loading" class="xp-caption ws-center" role="status">Loading...</p>
        <p v-else-if="!rows.length && !myRow" class="xp-caption ws-center">Nobody here yet. Play a board to be the first!</p>

        <div v-else class="ws-table-scroll">
          <table class="ws-table">
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col" class="name">Player</th>
                <th v-for="col in COLUMNS" :key="col.id" scope="col" :aria-sort="column === col.id ? (col.id === 'bestTime' ? 'ascending' : 'descending') : null">
                  <template v-if="col.fixed">{{ col.label }}</template>
                  <button v-else type="button" :class="{ on: column === col.id }" @click="column = col.id">{{ col.label }}<span aria-hidden="true">{{ column === col.id ? (col.id === 'bestTime' ? ' ▲' : ' ▼') : '' }}</span></button>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in rows" :key="row.uid" :class="{ me: row.uid === uid }">
                <td>{{ place(row) }}</td>
                <th scope="row" class="name">{{ row.name }}<template v-if="row.uid === uid"> (you)</template></th>
                <td v-for="col in COLUMNS" :key="col.id">{{ cell(row, col.id) }}</td>
              </tr>
              <tr v-if="myRow" class="me apart">
                <td>–</td>
                <th scope="row" class="name">{{ myRow.name }} (you{{ hidden ? ', hidden' : '' }})</th>
                <td v-for="col in COLUMNS" :key="col.id">{{ cell(myRow, col.id) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-if="rows.length" class="xp-caption ws-center">Top {{ TOP }}. Tap a column to sort by it.</p>

        <div class="ws-visibility">
          <label>
            <input type="checkbox" role="switch" :checked="!hidden" :disabled="busy || loading" @change="toggleHidden" />
            Show me on the leaderboard
          </label>
          <p class="xp-caption">
            <template v-if="hidden">Only you can see your statistics.</template>
            <template v-else>Your profile name and these statistics are visible to every signed-in player.</template>
            Games played signed out aren't counted.
          </p>
        </div>
      </template>
    </main>
  </div>
`;
