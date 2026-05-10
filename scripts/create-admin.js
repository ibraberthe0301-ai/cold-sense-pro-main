async function registerAdmin() {
  const response = await fetch('http://localhost:3001/auth/register', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      nom: 'Admin User',
      email: 'admin@example.com',
      password: 'password123',
    }),
  });

  const data = await response.json();
  console.log('Register response:', data);

  if (data.token) {
    // Now promote to admin
    const promoteResponse = await fetch('http://localhost:3001/user_roles', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${data.token}`,
      },
      body: JSON.stringify({
        user_id: data.user.id,
        role: 'admin',
      }),
    });

    const promoteData = await promoteResponse.json();
    console.log('Promote response:', promoteData);
  }
}

registerAdmin().catch(console.error);