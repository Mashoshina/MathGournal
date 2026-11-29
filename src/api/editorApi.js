import axios from 'axios'

const api = axios.create({
  baseURL: 'http://localhost:3001',
})

export const getUsers = () => api.get('/users')
export const getManuscripts = () => api.get('/manuscripts')
export const getReviews = () => api.get('/reviews')
export const getVolumes = () => api.get('/volumes')
export const getRealeses = () => api.get('/realeses')
