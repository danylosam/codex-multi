export type CustomStudioShortcut = {
  id: string
  label: string
  description: string
  mode: 'chat' | 'image'
  brainId: string
  imageModelId: string
  aspectRatio: '4:5' | '1:1' | '9:16'
  starterPrompt: string
}

export type CalibrationAnswers = {
  mainOfferAndObjection: string
  visualVibe: string
  monthlyGoal: 'vendas' | 'autoridade' | 'alcance'
}