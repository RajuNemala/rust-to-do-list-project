import { render, screen } from "@testing-library/react";
import App from "./App";

test("renders app title", () => {
  render(<App />);
  const title = screen.getByText(/to-do app/i);
  expect(title).toBeInTheDocument();
});

test("renders task input", () => {
  render(<App />);
  const input = screen.getByPlaceholderText(/enter task/i);
  expect(input).toBeInTheDocument();
});

test("renders filter buttons", () => {
  render(<App />);
  expect(screen.getByText(/all/i)).toBeInTheDocument();
  expect(screen.getByText(/pending/i)).toBeInTheDocument();
  expect(screen.getByText(/completed/i)).toBeInTheDocument();
});

test("renders search bar", () => {
  render(<App />);
  const search = screen.getByPlaceholderText(/search tasks/i);
  expect(search).toBeInTheDocument();
});

test("renders theme toggle", () => {
  render(<App />);
  const toggle = screen.getByLabelText(/switch to/i);
  expect(toggle).toBeInTheDocument();
});

test("renders sort dropdown", () => {
  render(<App />);
  const sort = screen.getByLabelText(/sort/i);
  expect(sort).toBeInTheDocument();
});
