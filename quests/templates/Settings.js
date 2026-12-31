export default /*html*/`
  <AppHeader title="Ajustes" back="/" />

  <main class="page">
    <!-- only a sample: it can't be opened -->
    <section class="group" inert>
      <h2>Así se ve</h2>
      <QuestCard :quest="SAMPLE" />
    </section>

    <OptionPicker label="Letra" name="font" fonts :options="FONTS"
      :model-value="settingsStore.font" @update:model-value="settingsStore.set({ font: $event })" />

    <OptionPicker label="Tema" name="theme" :options="THEMES"
      :model-value="settingsStore.theme" @update:model-value="settingsStore.set({ theme: $event })" />

    <p class="muted small">Se guarda solo en este dispositivo.</p>
  </main>

  <BottomNav />
`;
