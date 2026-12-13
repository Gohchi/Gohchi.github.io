// Tutti Frutti review: every player's answers per column, with points.
// Tapping someone's answer rejects it (or takes the rejection back). Invalid answers are out already.
//
//   <TuttiReviewTable :columns="columns" :players="[{ uid, name }]" :cells="score.cells"
//                     :my-uid="uid" :my-rejects="rejects" :can-vote="true" @toggle="key => ..." />

import { columnOf } from 'data/games/tutti-columns.js';
import { REASON_TEXT, isKnownWord } from 'data/games/tutti.js';

export default {
  props: {
    columns: { type: Array, required: true },
    players: { type: Array, required: true }, // [{ uid, name }]
    cells: { type: Object, required: true }, // scoreRound().cells
    totals: { type: Object, default: () => ({}) },
    myUid: String,
    myRejects: { type: Object, default: () => ({}) },
    canVote: Boolean,
    solo: Boolean, // one player: you mark your own answers
  },
  emits: ['toggle'],
  methods: {
    cellOf(uid, colId) {
      return this.cells[uid]?.[colId] || { word: '', valid: false, reason: 'empty', points: 0 };
    },
    columnOf,
    known: isKnownWord,
    reasonText(reason) {
      return REASON_TEXT[reason] || '';
    },
    votable(uid, colId) {
      return this.canVote && (this.solo || uid !== this.myUid) && this.cellOf(uid, colId).valid;
    },
    label(uid, colId) {
      const cell = this.cellOf(uid, colId);
      const mine = this.myRejects[uid + '|' + colId];
      return `${cell.word}: ${mine ? 'you rejected it, tap to accept' : 'tap to reject'}`;
    },
  },
  template: /*html*/`
    <div class="tutti-review" tabindex="0" aria-label="Answers of every player">
      <table>
        <thead>
          <tr>
            <th scope="col">Column</th>
            <th v-for="player in players" :key="player.uid" scope="col">
              {{ player.name }}<template v-if="player.uid === myUid && !solo"> (you)</template>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="colId in columns" :key="colId">
            <th scope="row">
              <span lang="ja">{{ columnOf(colId).jp }}</span>
              <small>{{ columnOf(colId).en }}</small>
            </th>
            <td v-for="player in players" :key="player.uid">
              <template v-for="cell in [cellOf(player.uid, colId)]" :key="'c'">
                <button
                  v-if="votable(player.uid, colId)"
                  type="button"
                  class="tutti-answer"
                  :class="{ rejected: cell.rejected, mine: myRejects[player.uid + '|' + colId], repeated: cell.repeated }"
                  :aria-pressed="Boolean(myRejects[player.uid + '|' + colId])"
                  :aria-label="label(player.uid, colId)"
                  @click="$emit('toggle', player.uid + '|' + colId)"
                >
                  <span class="tutti-word" lang="ja">{{ cell.word }}</span>
                  <span class="tutti-points">{{ cell.points }}</span>
                  <span v-if="known(cell.word)" class="tutti-known" title="This word is in the app's lists">✓ known</span>
                  <span v-if="cell.rejectVotes" class="tutti-votes">✗ {{ cell.rejectVotes }}</span>
                </button>
                <div
                  v-else
                  class="tutti-answer static"
                  :class="{ rejected: cell.rejected || !cell.valid, repeated: cell.repeated, empty: !cell.word }"
                >
                  <span class="tutti-word" lang="ja">{{ cell.word || '—' }}</span>
                  <span class="tutti-points">{{ cell.points }}</span>
                  <span v-if="cell.word && !cell.valid" class="tutti-why">{{ reasonText(cell.reason) }}</span>
                  <span v-else-if="known(cell.word)" class="tutti-known" title="This word is in the app's lists">✓ known</span>
                  <span v-if="cell.rejectVotes" class="tutti-votes">✗ {{ cell.rejectVotes }}</span>
                </div>
              </template>
            </td>
          </tr>
        </tbody>
        <tfoot v-if="Object.keys(totals).length">
          <tr>
            <th scope="row">Round</th>
            <td v-for="player in players" :key="player.uid" class="tutti-total">{{ totals[player.uid] || 0 }}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  `,
};
