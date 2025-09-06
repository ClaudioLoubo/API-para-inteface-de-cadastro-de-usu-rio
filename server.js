import express from 'express'
import { PrismaClient } from './generated/prisma/index.js'

const prisma = new PrismaClient()
const app = express()
app.use(express.json())

// -----------------------
// Rota POST /usuarios
// -----------------------
app.post('/usuarios', async (req, res) => {
  const { email, name, age } = req.body

  if (!email || !name || typeof age !== 'number') {
    return res.status(400).json({
      error: 'Campos obrigatórios: email, name e age (age deve ser número)'
    })
  }

  try {
    const user = await prisma.user.create({
      data: { email, name, age }
    })
    res.status(201).json(user)
  } catch (err) {
    console.error('Erro completo:', err)
    if (err.code === 'P2002') {
      return res.status(400).json({ error: 'Email já cadastrado' })
    }
    res.status(500).json({ error: 'Erro ao criar usuário' })
  }
})

// -----------------------
// Rota GET /usuarios (com filtro por query)
// -----------------------
app.get('/usuarios', async (req, res) => {
  try {
    const { name, age } = req.query

    const filters = {}
    if (name) {
      filters.name = { contains: name, mode: 'insensitive' } // busca parcial e sem case sensitive
    }
    if (age) {
      filters.age = parseInt(age)
    }

    const users = await prisma.user.findMany({
      where: filters
    })

    res.status(200).json(users)
  } catch (err) {
    console.error('Erro completo:', err)
    res.status(500).json({ error: 'Erro ao listar usuários' })
  }
})

// -----------------------
// Rota GET /usuarios/:id
// -----------------------
app.get('/usuarios/:id', async (req, res) => {
  const { id } = req.params
  try {
    const user = await prisma.user.findUnique({
      where: { id }
    })
    if (!user) return res.status(404).json({ error: 'Usuário não encontrado' })
    res.status(200).json(user)
  } catch (err) {
    console.error('Erro completo:', err)
    res.status(500).json({ error: 'Erro ao buscar usuário' })
  }
})

// -----------------------
// Rota PUT /usuarios/:id
// -----------------------
app.put('/usuarios/:id', async (req, res) => {
  const { id } = req.params
  const { email, name, age } = req.body

  if (!email && !name && age === undefined) {
    return res.status(400).json({
      error: 'Informe pelo menos um campo para atualizar: email, name ou age'
    })
  }

  try {
    const updatedUser = await prisma.user.update({
      where: { id },
      data: {
        ...(email && { email }),
        ...(name && { name }),
        ...(typeof age === 'number' && { age })
      }
    })
    res.status(200).json(updatedUser)
  } catch (err) {
    console.error('Erro completo:', err)
    if (err.code === 'P2025') {
      return res.status(404).json({ error: 'Usuário não encontrado' })
    }
    if (err.code === 'P2002') {
      return res.status(400).json({ error: 'Email já cadastrado' })
    }
    res.status(500).json({ error: 'Erro ao atualizar usuário' })
  }
})

// -----------------------
// Rota DELETE /usuarios/:id
// -----------------------
app.delete('/usuarios/:id', async (req, res) => {
  const { id } = req.params
  try {
    await prisma.user.delete({ where: { id } })
    res.status(200).json({ message: 'Usuário removido com sucesso' })
  } catch (err) {
    console.error('Erro completo:', err)
    if (err.code === 'P2025') {
      return res.status(404).json({ error: 'Usuário não encontrado' })
    }
    res.status(500).json({ error: 'Erro ao remover usuário' })
  }
})

// -----------------------
// Servidor rodando
// -----------------------
const PORT = 3000
app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`)
})

// -----------------------
// Desconexão segura do Prisma
// -----------------------
process.on('SIGINT', async () => {
  console.log('Desconectando Prisma Client...')
  await prisma.$disconnect()
  process.exit(0)
})
