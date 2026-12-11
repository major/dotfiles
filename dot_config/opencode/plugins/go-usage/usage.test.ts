import { expect, test } from "bun:test"
import { label } from "./usage"

test("shows percent used for each window, including zero", () => {
  expect(label({ rolling: { percent: 0 }, weekly: { percent: 42 }, monthly: { percent: 100 } }))
    .toBe("Go 0/42/100%")
})

test("does not report missing usage as zero", () => {
  expect(label(undefined)).toBe("Go n/a")
})
