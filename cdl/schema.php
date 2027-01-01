<?php
declare(strict_types=1);
if (!function_exists('config')) { http_response_code(404);exit; }
// Instalação aditiva. Só a base dedicada, explicitamente indicada no arquivo privado.
function cdl_schema(PDO $pdo):void {
    $dbName=$pdo->query('SELECT DATABASE()')->fetchColumn();
    if(!preg_match('/^(?:[a-zA-Z0-9]+_)?cdl_principal$/D',$dbName)&&!(cdl_stage()&&$dbName==='cdl_stage')) throw new RuntimeException('Base não habilitada');
    $lock="cdl-port-v1-".$dbName;
    $q=$pdo->prepare('SELECT GET_LOCK(?,8)');$q->execute([$lock]);
    if((int)$q->fetchColumn()!==1)throw new RuntimeException('Configuração ocupada');
    try{
        $existing=$pdo->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN);
        $sql=file_get_contents(__DIR__.'/members.sql')."\n".file_get_contents(__DIR__.'/news.sql');
        preg_match_all('/CREATE TABLE IF NOT EXISTS ([a-z_]+) /',$sql,$names);
        if(count($names[1])!==24||array_diff($existing,$names[1])) throw new RuntimeException('Estrutura inesperada');
        $sql=preg_replace('/^--.*$/m','',$sql);
        foreach(preg_split('/;\s*(?:\n|$)/',$sql) as $statement){
            $statement=trim($statement);
            if($statement==='')continue;
            if(!preg_match('/^(?:SET NAMES utf8mb4|CREATE TABLE IF NOT EXISTS |INSERT INTO (?:cdl_projects|cdl_organizations|interests)\b)/',$statement))throw new RuntimeException('Instrução inválida');
            // Do not re-seed an existing production catalog for an additive update.
            if(in_array('admin_audit_logs',$existing,true)&&str_starts_with($statement,'INSERT INTO '))continue;
            $pdo->exec($statement);
        }
        if(count($pdo->query('SHOW TABLES')->fetchAll())!==24)throw new RuntimeException('Faltam tabelas');
        $pdo->query('SELECT id FROM cdl_members LIMIT 0');
        $pdo->query('SELECT id FROM subscribers LIMIT 0');
        $pdo->query('SELECT id FROM admin_audit_logs LIMIT 0');
    }finally{
        $q=$pdo->prepare('SELECT RELEASE_LOCK(?)');$q->execute([$lock]);
    }
}
