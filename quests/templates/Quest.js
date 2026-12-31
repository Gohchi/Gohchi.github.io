export default /*html*/`
  <AppHeader :title="title" :back="back" />

  <main v-if="!quest" class="page">
    <div class="empty">
      <p class="empty-icon" aria-hidden="true">🌫️</p>
      <h2>Esta quest ya no existe</h2>
      <router-link to="/" class="button">Volver al inicio</router-link>
    </div>
  </main>

  <main v-else class="page">
    <div class="quest-info">
      <span class="chip"><span aria-hidden="true">{{ type.icon }}</span> {{ type.label }}</span>
      <span v-if="quest.createdBy" class="muted small">De {{ quest.createdBy }}</span>
      <span class="spacer"></span>
      <button type="button" class="button button-ghost" @click="editing = true">Editar</button>
    </div>

    <div v-if="isDone" class="card done-banner">
      <span aria-hidden="true">🏆</span>
      <strong>Misión cumplida<template v-if="quest.completedBy"> por {{ quest.completedBy }}</template></strong>
      <button type="button" class="button" @click="questsStore.reactivate(quest)">Reactivar</button>
    </div>

    <template v-else>
      <div v-if="progress.total && !quest.regular" class="quest-progress">
        <div class="bar" role="progressbar" aria-label="Progreso" :aria-valuenow="progress.done" aria-valuemin="0" :aria-valuemax="progress.total">
          <div :style="{ width: progress.percent + '%' }"></div>
        </div>
        <span class="small">{{ progress.done }}/{{ progress.total }}</span>
      </div>
      <SuggestInput :type="quest.type" :exclude="pendingTexts" @add="questsStore.addItem(quest, $event)" />
    </template>

    <ul v-if="items.length" class="card items">
      <ItemRow v-for="item in items" :key="item.id" :item="item" :readonly="isDone"
        @toggle="questsStore.toggleItem(quest, item.id)"
        @edit="questsStore.editItem(quest, item.id, $event)"
        @remove="questsStore.removeItem(quest, item.id)" />
    </ul>
    <p v-else class="muted empty-items">{{ quest.regular ? 'No falta nada.' : 'Sin ítems.' }}</p>

    <details v-if="gotItems.length" class="got">
      <summary>Ya conseguido ({{ gotItems.length }})</summary>
      <ul class="card items">
        <ItemRow v-for="item in gotItems" :key="item.id" :item="item"
          @toggle="questsStore.toggleItem(quest, item.id)"
          @edit="questsStore.editItem(quest, item.id, $event)"
          @remove="questsStore.removeItem(quest, item.id)" />
      </ul>
    </details>

    <div class="quest-actions">
      <button type="button" class="button button-danger" @click="remove">Eliminar</button>
      <span class="spacer"></span>
      <button v-if="!isDone && !quest.regular" type="button" class="button" @click="questsStore.complete(quest)">Completar</button>
    </div>
  </main>

  <ModalShell :open="editing && !!quest" label="Editar quest" @close="editing = false">
    <QuestForm :quest="quest" @save="saveInfo" />
  </ModalShell>
`;
