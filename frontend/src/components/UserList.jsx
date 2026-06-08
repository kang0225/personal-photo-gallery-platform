// The user list is visible to everyone, signed in or not (requirements 2 & 3).
export default function UserList({ users }) {
  return (
    <div className="card">
      <h2>Users ({users.length})</h2>
      {users.length === 0 ? (
        <p className="muted">No users yet.</p>
      ) : (
        <ul className="user-list">
          {users.map((u) => (
            <li key={u.id}>
              <span className="avatar">{u.username.charAt(0).toUpperCase()}</span>
              {u.username}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
