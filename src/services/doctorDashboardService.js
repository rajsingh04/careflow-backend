const INDIA_SURVEILLANCE_URL = 'https://disease.sh/v3/covid-19/countries/India?strict=true'
const RAJASTHAN_AQI_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality?latitude=26.9124&longitude=75.7873&current=us_aqi,pm2_5,pm10'

async function fetchJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(3500) })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return response.json()
}

function getAqiRisk(aqi) {
  if (aqi == null) return { level: 'Moderate', note: 'Seasonal dust & urban particulates in Jaipur.' }
  if (aqi >= 200) return { level: 'Very High', note: `Jaipur AQI is ${aqi} — expect higher asthma, COPD & allergic bronchitis visits.` }
  if (aqi >= 150) return { level: 'High', note: `Jaipur AQI is ${aqi} — elevated respiratory & throat irritation cases likely.` }
  if (aqi >= 100) return { level: 'Moderate', note: `Jaipur AQI is ${aqi} — sensitive patients may present with mild respiratory symptoms.` }
  return { level: 'Low', note: `Jaipur AQI is ${aqi} — air quality is relatively clear today.` }
}

function buildPeakDiseases(indiaStats, rajasthanAirQuality) {
  const aqiRisk = getAqiRisk(rajasthanAirQuality?.usAqi)
  const month = new Date().getMonth() + 1
  const isMonsoon = month >= 7 && month <= 10
  const isWinter = month >= 11 || month <= 2

  return [
    {
      name: 'Seasonal Influenza & Viral URI',
      region: 'India · Rajasthan',
      trend: isWinter ? 'Peak' : 'Rising',
      severity: isWinter ? 'High' : 'Moderate',
      summary: 'Upper respiratory tract infections, fever, and cough across urban OPD clinics.',
    },
    {
      name: 'Respiratory & AQI-linked Asthma / Bronchitis',
      region: 'Jaipur, Rajasthan',
      trend: aqiRisk.level === 'High' || aqiRisk.level === 'Very High' ? 'Peak' : 'Active',
      severity: aqiRisk.level,
      summary: aqiRisk.note,
    },
    {
      name: 'Dengue & Vector-borne Fever',
      region: 'India · Rajasthan',
      trend: isMonsoon ? 'Peak' : 'Monitored',
      severity: isMonsoon ? 'High' : 'Moderate',
      summary: 'Platelet-drop viral fevers and vector-borne cases monitored across Jaipur & nearby districts.',
    },
    {
      name: 'Type 2 Diabetes & Hypertension Follow-ups',
      region: 'India · National NCD',
      trend: 'Steady High',
      severity: 'Moderate',
      summary: 'Chronic metabolic & cardiovascular management remains a top repeat-visit driver.',
    },
    {
      name: 'Acute Gastroenteritis & Water-borne Illness',
      region: 'Rajasthan',
      trend: isMonsoon ? 'Rising' : 'Baseline',
      severity: isMonsoon ? 'Moderate' : 'Low',
      summary: 'GI infections and dehydration cases requiring oral rehydration and follow-up.',
    },
  ]
}

export async function fetchRegionalDiseaseData() {
  const [indiaResult, aqiResult] = await Promise.allSettled([
    fetchJson(INDIA_SURVEILLANCE_URL),
    fetchJson(RAJASTHAN_AQI_URL),
  ])

  const indiaData = indiaResult.status === 'fulfilled' ? indiaResult.value : null
  const aqiData = aqiResult.status === 'fulfilled' ? aqiResult.value?.current : null

  const indiaStats = indiaData ? {
    country: indiaData.country || 'India',
    cases: indiaData.cases ?? 0,
    active: indiaData.active ?? 0,
    recovered: indiaData.recovered ?? 0,
    todayCases: indiaData.todayCases ?? 0,
    updatedAt: indiaData.updated ? new Date(indiaData.updated).toISOString() : null,
  } : null

  const rajasthanAirQuality = aqiData ? {
    city: 'Jaipur, Rajasthan',
    usAqi: aqiData.us_aqi ?? null,
    pm25: aqiData.pm2_5 ?? null,
    pm10: aqiData.pm10 ?? null,
  } : null

  const sources = []
  if (indiaStats) sources.push('disease.sh (India)')
  if (rajasthanAirQuality) sources.push('Open-Meteo Air Quality (Jaipur, Rajasthan)')

  return {
    liveApiConnected: sources.length > 0,
    sources,
    indiaStats,
    rajasthanAirQuality,
    peakDiseases: buildPeakDiseases(indiaStats, rajasthanAirQuality),
  }
}

export function summarizeDoctorDashboard(appointments = [], doctors = [], departments = []) {
  const doctorMap = new Map(doctors.map((doc) => [doc.slug || doc.id, doc]))
  const departmentMap = new Map(departments.map((dept) => [dept.slug || dept.id, dept.name]))

  const patientMap = new Map()
  const departmentCounts = new Map()
  let confirmed = 0
  let visited = 0
  let cancelled = 0

  for (const item of appointments) {
    if (item.status === 'Confirmed') confirmed += 1
    else if (item.status === 'Visited') visited += 1
    else if (item.status === 'Cancelled') cancelled += 1

    const doctor = doctorMap.get(item.doctorId)
    const departmentName = departmentMap.get(doctor?.department) || doctor?.specialty || 'General'
    if (item.status !== 'Cancelled') {
      departmentCounts.set(departmentName, (departmentCounts.get(departmentName) || 0) + 1)
    }

    const key = item.phone || item.patientName
    const current = patientMap.get(key) || {
      patientName: item.patientName,
      phone: item.phone,
      age: item.age,
      totalVisits: 0,
      visitedCount: 0,
      confirmedCount: 0,
      lastVisitDate: item.date,
      recentReason: item.reason,
      departments: new Set(),
    }

    current.totalVisits += 1
    if (item.status === 'Visited') current.visitedCount += 1
    if (item.status === 'Confirmed') current.confirmedCount += 1
    if (item.date >= current.lastVisitDate) {
      current.lastVisitDate = item.date
      current.recentReason = item.reason
      current.patientName = item.patientName
      current.age = item.age
    }
    current.departments.add(departmentName)
    patientMap.set(key, current)
  }

  const patients = [...patientMap.values()]
    .map((entry) => ({
      ...entry,
      departments: [...entry.departments],
      isRegular: entry.totalVisits >= 2,
    }))
    .sort((a, b) => b.totalVisits - a.totalVisits || b.lastVisitDate.localeCompare(a.lastVisitDate))

  const regularPatientsCount = patients.filter((p) => p.isRegular).length

  const topDepartments = [...departmentCounts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)

  return {
    summary: {
      totalAppointments: appointments.length,
      confirmed,
      visited,
      cancelled,
      uniquePatients: patients.length,
      regularPatientsCount,
    },
    regularPatients: patients.slice(0, 8),
    topDepartments,
  }
}
