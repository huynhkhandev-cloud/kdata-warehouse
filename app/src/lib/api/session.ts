const TOKEN_KEY = 'kdata.token'

export const readToken = (): string | null => window.localStorage.getItem(TOKEN_KEY)
export const storeToken = (token: string): void => window.localStorage.setItem(TOKEN_KEY, token)
export const forgetToken = (): void => window.localStorage.removeItem(TOKEN_KEY)
