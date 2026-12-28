import express from 'express'
import cors from 'cors'
import aiRouter from './routes/ai.js' // ajusta o caminho se for src/routes/ai.js

const app = express()
app.use(cors())
app.use(express.json())

app.use('/api/ai', aiRouter)

const PORT = process.env.PORT || 3000
app.listen(PORT, () => console.log(`API a correr na porta ${PORT}`))
