import { openDB } from 'idb'

const DB_NAME = 'budgy-offline'
const STORE_NAME = 'pending_mutations'

let dbPromise = null

function getDb() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, 1, {
      upgrade(db) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true })
      },
    })
  }
  return dbPromise
}

// service/fn identify which exported function to replay (see boot/offlineSync.js's registry)
export async function enqueue(service, fn, args) {
  const db = await getDb()
  return db.add(STORE_NAME, { service, fn, args, createdAt: Date.now() })
}

export async function getAll() {
  const db = await getDb()
  return db.getAll(STORE_NAME)
}

export async function remove(id) {
  const db = await getDb()
  return db.delete(STORE_NAME, id)
}

export async function count() {
  const db = await getDb()
  return db.count(STORE_NAME)
}
