/** Every answer, right or wrong, the moment it was checked. */
export type Answered = (id: string, right: boolean, response: string) => void;
