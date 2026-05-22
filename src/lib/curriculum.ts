// src/lib/curriculum.ts
// Part 1: Financial curriculum mapping
// Loads financial_concepts.json and provides query helpers for the quest engine

import conceptsData from '../../data/curriculum/financial_concepts.json'
import type { DifficultyTier } from '../types/user'

interface ConceptMeta {
  id: string
  title: string
  world: string
  description: string
  keyTerms: string[]
  xpWeight: number
  difficulty: number
  prerequisites: string[]
  questIds: string[]
  miniGame: string
  learningObjectives: string[]
  realWorldLink?: string
  formula?: string
}

interface WorldConfig {
  label: string
  minLevel: number
  color: string
}

// ── Accessors ──────────────────────────────────────────────────────────────────

/** All concept definitions from the JSON curriculum */
export const getAllConcepts = (): ConceptMeta[] =>
  conceptsData.concepts as ConceptMeta[]

/** World configuration map */
export const getWorlds = (): Record<string, WorldConfig> =>
  conceptsData.worlds as Record<string, WorldConfig>

/** Get a single concept by ID */
export const getConceptById = (id: string): ConceptMeta | undefined =>
  getAllConcepts().find(c => c.id === id)

/** Get all concepts available for a given player level */
export const getConceptsForLevel = (level: number): ConceptMeta[] => {
  const worlds = getWorlds()
  return getAllConcepts().filter(concept => {
    const world = worlds[concept.world]
    return world ? world.minLevel <= level : false
  })
}

/** Get concepts by world (world = zone / area in the game map) */
export const getConceptsByWorld = (world: string): ConceptMeta[] =>
  getAllConcepts().filter(c => c.world === world)

/** Map a concept ID to its associated quest IDs */
export const getQuestIdsForConcept = (conceptId: string): string[] =>
  getConceptById(conceptId)?.questIds ?? []

/** Check if player meets prerequisites to access a concept */
export const meetsPrerequisites = (
  conceptId: string,
  completedConceptIds: string[]
): boolean => {
  const concept = getConceptById(conceptId)
  if (!concept) return false
  return concept.prerequisites.every(prereq => completedConceptIds.includes(prereq))
}

/** Map difficulty number (1–5) to DifficultyTier enum */
export const difficultyToTier = (difficulty: number): DifficultyTier => {
  const map: Record<number, DifficultyTier> = {
    1: 'BEGINNER',
    2: 'INTERMEDIATE',
    3: 'ADVANCED',
    4: 'EXPERT',
    5: 'MASTER',
  }
  return map[difficulty] ?? 'BEGINNER'
}

/** Get all key terms across the curriculum (for glossary / search) */
export const getAllKeyTerms = (): Array<{ term: string; conceptId: string; world: string }> =>
  getAllConcepts().flatMap(concept =>
    concept.keyTerms.map(term => ({
      term,
      conceptId: concept.id,
      world: concept.world,
    }))
  )

/** Get learning objectives for a concept (used in quest intro screens) */
export const getLearningObjectives = (conceptId: string): string[] =>
  getConceptById(conceptId)?.learningObjectives ?? []

/** Get the concept graph as an adjacency list (for prerequisite visualization) */
export const getConceptGraph = (): Record<string, string[]> => {
  const graph: Record<string, string[]> = {}
  getAllConcepts().forEach(concept => {
    graph[concept.id] = concept.prerequisites
  })
  return graph
}

/** Topological sort of concepts — returns learning order */
export const getLearningPath = (startWorld?: string): ConceptMeta[] => {
  const concepts = startWorld
    ? getConceptsByWorld(startWorld)
    : getAllConcepts()

  const sorted: ConceptMeta[] = []
  const visited = new Set<string>()

  const visit = (concept: ConceptMeta) => {
    if (visited.has(concept.id)) return
    visited.add(concept.id)
    concept.prerequisites
      .map(id => getConceptById(id))
      .filter(Boolean)
      .forEach(prereq => visit(prereq!))
    sorted.push(concept)
  }

  concepts.forEach(visit)
  return sorted
}
