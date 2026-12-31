import { ref } from 'vue'

// Remplace window.confirm() : une seule popin (ConfirmDialog.vue, montée dans
// AdminApp.vue), ouverte depuis n'importe quelle page de l'admin.
//   if (!await confirm({ title: 'Supprimer ?' })) return
// Par défaut : une suppression (rouge, corbeille). `tone` ('danger' ou
// 'blurple'), `icon` et `confirmLabel` adaptent la popin aux autres actions.
const request = ref(null)
let resolvePending = null

export function useConfirm() {
  function confirm({ title, message = '', confirmLabel = 'Supprimer', icon = 'trash', tone = 'danger' }) {
    resolvePending?.(false)
    request.value = { title, message, confirmLabel, icon, tone }
    return new Promise((resolve) => { resolvePending = resolve })
  }

  function answer(accepted) {
    resolvePending?.(accepted)
    resolvePending = null
    request.value = null
  }

  return { request, confirm, answer }
}
