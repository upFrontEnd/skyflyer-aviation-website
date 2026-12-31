<script setup>
import { computed, ref } from 'vue'
import { useAirlinesData } from '../useAirlinesData.js'
import { getPublicImageUrl } from '../../lib/supabase.js'
import ImageUploader from './ImageUploader.vue'
import { useConfirm } from '../useConfirm.js'
import AdminIcon from './AdminIcon.vue'
import FormStatus from './FormStatus.vue'
import ColorField from './ColorField.vue'

const { airlines, loading, error, addAirline, updateAirline, deleteAirline } = useAirlinesData()
const { confirm } = useConfirm()

const ICAO_PATTERN = '[A-Za-z0-9]{3}'
const DEFAULT_BG = '#ffffff'

const blank = () => ({ icao: '', name: '', logo_path: null, logo_width: null, logo_height: null, logo_bg: DEFAULT_BG })
const newAirline = ref(blank())
const adding = ref(false)
const addFeedback = ref({ message: '' })
const listFeedback = ref({ message: '' })
// Change de valeur après chaque ajout pour remonter un ImageUploader vide.
const uploaderKey = ref(0)

const missingLogos = computed(() => airlines.value.filter(a => !a.logo_path).length)

const normalizeIcao = (value) => value.trim().toUpperCase()

// 23505 et 23514 : codes Postgres pour une contrainte d'unicité ou de
// format (check) non respectée.
function errorMessage(err) {
  if (err.code === '23505') return 'Ce code OACI est déjà utilisé.'
  if (err.code === '23514') return 'Le code OACI doit comporter 3 caractères et le nom ne peut pas être vide.'
  return `Échec de l'enregistrement : ${err.message}`
}

const logoFields = ({ path, width, height }) => ({ logo_path: path, logo_width: width, logo_height: height })

async function onAdd() {
  adding.value = true
  addFeedback.value = { message: '' }
  try {
    await addAirline({
      ...newAirline.value,
      icao: normalizeIcao(newAirline.value.icao),
      name: newAirline.value.name.trim()
    })
    newAirline.value = blank()
    uploaderKey.value++
    addFeedback.value = { tone: 'success', message: 'Compagnie ajoutée.' }
  } catch (err) {
    addFeedback.value = { tone: 'error', message: errorMessage(err) }
  } finally {
    adding.value = false
  }
}

async function save(airline, fields) {
  try {
    await updateAirline(airline.id, fields)
    listFeedback.value = { tone: 'success', message: 'Modification enregistrée.' }
    return true
  } catch (err) {
    listFeedback.value = { tone: 'error', message: errorMessage(err) }
    return false
  }
}

// Enregistrement au blur. En cas de refus, le champ reprend la valeur en base.
async function onEditField(airline, field, input) {
  const previous = airline[field]
  const value = field === 'icao' ? normalizeIcao(input.value) : input.value.trim()
  input.value = value
  if (!await save(airline, { [field]: value })) input.value = previous
}

// Couleurs en cours de choix, par id : l'aperçu les suit en direct, puis on
// revient à la valeur en base une fois l'enregistrement terminé ou refusé.
const pendingColors = ref({})
const colorOf = (airline) => pendingColors.value[airline.id] ?? airline.logo_bg ?? DEFAULT_BG

async function onCommitColor(airline, color) {
  await save(airline, { logo_bg: color })
  delete pendingColors.value[airline.id]
}

async function onDelete(airline) {
  const accepted = await confirm({
    title: `Supprimer ${airline.name} (${airline.icao}) ?`,
    message: 'La compagnie et son logo seront retirés de l\'overlay de navigation. Cette action est définitive.'
  })
  if (!accepted) return
  try {
    await deleteAirline(airline.id)
    listFeedback.value = { tone: 'success', message: `${airline.name} supprimée.` }
  } catch (err) {
    listFeedback.value = { tone: 'error', message: errorMessage(err) }
  }
}
</script>

<template>
  <p v-if="loading" class="muted">Chargement…</p>
  <p v-else-if="error" class="card empty">Impossible de charger les compagnies : {{ error }}</p>
  <div v-else class="form-layout">
    <div class="form-layout__main">
      <p v-if="!airlines.length" class="card empty">Aucune compagnie pour le moment.</p>
      <ul v-else class="airline-grid">
        <li v-for="airline in airlines" :key="airline.id" class="card airline" :style="{ '--logo-bg': colorOf(airline) }">
          <ImageUploader
            folder="airlines"
            allow-svg
            :current-url="getPublicImageUrl(airline.logo_path)"
            @uploaded="(result) => save(airline, logoFields(result))"
          />
          <div class="airline__fields">
            <div class="field">
              <label class="field__label" :for="`airline-icao-${airline.id}`">OACI</label>
              <input :id="`airline-icao-${airline.id}`" class="input airline__icao" type="text" maxlength="3" :value="airline.icao" @change="onEditField(airline, 'icao', $event.target)" />
            </div>
            <div class="field">
              <label class="field__label" :for="`airline-name-${airline.id}`">Nom</label>
              <input :id="`airline-name-${airline.id}`" class="input" type="text" :value="airline.name" @change="onEditField(airline, 'name', $event.target)" />
            </div>
            <button class="icon-btn icon-btn--danger" type="button" :aria-label="`Supprimer ${airline.name}`" title="Supprimer" @click="onDelete(airline)">
              <AdminIcon name="trash" :size="18" />
            </button>
            <div class="field field--wide">
              <label class="field__label" :for="`airline-bg-${airline.id}`">Couleur de fond</label>
              <ColorField
                :id="`airline-bg-${airline.id}`"
                :model-value="colorOf(airline)"
                @update:model-value="(color) => pendingColors[airline.id] = color"
                @commit="(color) => onCommitColor(airline, color)"
              />
            </div>
          </div>
        </li>
      </ul>
      <FormStatus :tone="listFeedback.tone" :message="listFeedback.message" />
      <p class="hint">
        Les modifications sont enregistrées dès que tu quittes le champ, et reprises par l'overlay en une minute environ.
        <template v-if="missingLogos">Compagnies sans logo, ignorées par l'overlay : {{ missingLogos }}.</template>
      </p>
    </div>

    <aside class="form-layout__aside form-layout__aside--sticky">
      <form class="card" @submit.prevent="onAdd">
        <div class="card__header">
          <div>
            <h2 class="card__title">Ajouter une compagnie</h2>
            <p class="card__subtitle">SVG ou PNG à fond transparent, sans marges</p>
          </div>
        </div>
        <div class="fields">
          <div class="field airline" :style="{ '--logo-bg': newAirline.logo_bg }">
            <span class="field__label">Logo</span>
            <ImageUploader :key="uploaderKey" folder="airlines" allow-svg @uploaded="(result) => Object.assign(newAirline, logoFields(result))" />
          </div>
          <div class="field">
            <label class="field__label" for="new-airline-icao">Code OACI</label>
            <input id="new-airline-icao" v-model="newAirline.icao" class="input airline__icao" type="text" maxlength="3" :pattern="ICAO_PATTERN" title="3 lettres ou chiffres" placeholder="AFR" required />
          </div>
          <div class="field">
            <label class="field__label" for="new-airline-name">Nom</label>
            <input id="new-airline-name" v-model="newAirline.name" class="input" type="text" placeholder="Air France" required />
          </div>
          <div class="field">
            <label class="field__label" for="new-airline-bg">Couleur de fond</label>
            <ColorField id="new-airline-bg" v-model="newAirline.logo_bg" />
          </div>
        </div>
        <div class="card__actions">
          <button class="btn btn--primary btn--block" type="submit" :disabled="adding || !newAirline.logo_path">
            <AdminIcon name="plus" :size="18" />
            {{ adding ? 'Ajout…' : 'Ajouter' }}
          </button>
          <FormStatus :tone="addFeedback.tone" :message="addFeedback.message" />
        </div>
      </form>
    </aside>
  </div>
</template>
