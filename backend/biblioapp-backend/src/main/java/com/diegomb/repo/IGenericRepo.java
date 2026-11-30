package com.diegomb.repo;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.repository.NoRepositoryBean;

@NoRepositoryBean // Esto porque aún no sabemos de qué tipo es el bean
public interface IGenericRepo<T, ID> extends JpaRepository<T, ID> {

}
