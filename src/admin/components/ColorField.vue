<script setup>
// Sélecteur de couleur : pastille native + code hexadécimal.
// update:modelValue suit le choix en direct (aperçu), commit n'est émis
// qu'une fois la couleur validée (enregistrement).
const props = defineProps({
  id: { type: String, required: true },
  modelValue: { type: String, required: true }
})
const emit = defineEmits(['update:modelValue', 'commit'])

// Accepte « #1A2B3C », « 1a2b3c » ou la forme courte « #abc ».
function parseHex(value) {
  const hex = value.trim().replace(/^#/, '').toLowerCase()
  if (/^[0-9a-f]{6}$/.test(hex)) return `#${hex}`
  if (/^[0-9a-f]{3}$/.test(hex)) return `#${hex.replace(/./g, '$&$&')}`
  return null
}

function onHexChange(input) {
  const color = parseHex(input.value)
  input.value = color ?? props.modelValue
  if (!color) return
  emit('update:modelValue', color)
  emit('commit', color)
}
</script>

<template>
  <div class="color-field">
    <input
      class="color-field__swatch"
      type="color"
      :value="modelValue"
      aria-label="Choisir la couleur de fond"
      @input="emit('update:modelValue', $event.target.value)"
      @change="emit('commit', $event.target.value)"
    />
    <input :id="id" class="input" type="text" maxlength="7" spellcheck="false" :value="modelValue" @change="onHexChange($event.target)" />
  </div>
</template>
