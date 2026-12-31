<script setup>
import { ref, watch } from 'vue'
import { useConfirm } from '../useConfirm.js'
import AdminIcon from './AdminIcon.vue'

const { request, answer } = useConfirm()
const dialog = ref(null)

// <dialog> natif : showModal() garde le focus dans la popin, bloque le reste
// de la page et gère la touche Échap (événement cancel).
watch(request, (value) => {
  if (value) dialog.value.showModal()
  else dialog.value.close()
}, { flush: 'post' })
</script>

<template>
  <dialog
    ref="dialog"
    class="confirm"
    aria-labelledby="confirm-title"
    aria-describedby="confirm-message"
    @cancel.prevent="answer(false)"
    @mousedown.self="answer(false)"
  >
    <div v-if="request" class="confirm__body">
      <span class="confirm__icon" :class="`confirm__icon--${request.tone}`"><AdminIcon :name="request.icon" :size="22" /></span>
      <h2 id="confirm-title" class="confirm__title">{{ request.title }}</h2>
      <p id="confirm-message" class="confirm__message">{{ request.message }}</p>
      <div class="btn-row confirm__actions">
        <button class="btn" type="button" autofocus @click="answer(false)">Annuler</button>
        <button class="btn" :class="`btn--${request.tone}`" type="button" @click="answer(true)">{{ request.confirmLabel }}</button>
      </div>
    </div>
  </dialog>
</template>
