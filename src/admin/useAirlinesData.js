import { ref } from 'vue'
import { supabase } from '../lib/supabase.js'

// Compagnies aériennes de l'overlay de navigation (projet
// stream-navi-overlay), qui lit cette même table. Même principe que
// usePartnersData.js, mais rangé côté admin : le site public ne s'en sert pas.
const airlines = ref([])
const loading = ref(true)
const error = ref(null)
let hasFetched = false

// `loading` ne concerne que le premier chargement : après une modification,
// la liste est rafraîchie sans disparaître de l'écran.
async function fetchAirlines() {
  if (!supabase) {
    error.value = 'Supabase non configuré (VITE_SUPABASE_URL/VITE_SUPABASE_ANON_KEY manquants dans .env)'
    loading.value = false
    return
  }

  const { data, error: fetchError } = await supabase
    .from('airlines')
    .select('*')
    .order('name', { ascending: true })

  error.value = fetchError?.message ?? null
  if (!fetchError) airlines.value = data
  loading.value = false
}

async function run(query) {
  const { error: queryError } = await query
  if (queryError) throw queryError
  await fetchAirlines()
}

function table() {
  if (!supabase) throw new Error('Supabase non configuré')
  return supabase.from('airlines')
}

export function useAirlinesData() {
  if (!hasFetched) {
    hasFetched = true
    fetchAirlines()
  }

  const addAirline = async (fields) => run(table().insert(fields))
  const updateAirline = async (id, fields) => run(table().update(fields).eq('id', id))
  const deleteAirline = async (id) => run(table().delete().eq('id', id))

  return { airlines, loading, error, addAirline, updateAirline, deleteAirline }
}
